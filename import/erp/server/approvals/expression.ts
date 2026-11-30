/**
 * Condition expressions of approval rules (Oracle BPM's rule editor): conditions on the amount,
 * the discount and the document date with ranges, and on department, yard, cost centre, item
 * group, supplier or customer, project and budget status with "is one of" / "is not one of",
 * combined in AND/OR groups up to three deep. Pure, so the rules are unit-tested; the rule form's
 * editor builds the same shape and the server checks it with `parseExpression` before saving.
 */
import { z } from "zod";
import type { ApprovalContext } from "./conditions";
import {
  fieldConditionMet,
  fieldConditionProblem,
  fieldConditionSchema,
  fieldConditionText,
  type DocumentFacts,
  type FieldCondition,
} from "./field-conditions";

export const NUMBER_FIELDS = ["amount", "discountPct", "rateDeviationPct"] as const;
export const DATE_FIELDS = ["docDate"] as const;
export const LIST_FIELDS = [
  "department",
  "branch",
  "costCentre",
  "itemGroup",
  "party",
  "project",
  "requesterPosition",
  "requesterGrade",
] as const;

export type NumberField = (typeof NUMBER_FIELDS)[number];
export type ListField = (typeof LIST_FIELDS)[number];

export type NumberCondition = {
  kind: "number";
  field: NumberField;
  op: "between" | "gte" | "gt" | "lte" | "lt" | "eq";
  value: number;
  /** Upper end of "between" (inclusive). */
  value2?: number | null;
};
export type DateCondition = {
  kind: "date";
  field: "docDate";
  op: "between" | "onOrAfter" | "onOrBefore";
  /** yyyy-mm-dd */
  value: string;
  value2?: string | null;
};
export type ListCondition = { kind: "list"; field: ListField; op: "in" | "notIn"; values: string[] };
export type BudgetCondition = { kind: "budget"; op: "is"; value: "OVER" | "WITHIN" | "NONE" };
export type Condition = NumberCondition | DateCondition | ListCondition | BudgetCondition | FieldCondition;
export type ExprGroup = { kind: "group"; match: "ALL" | "ANY"; items: ExprNode[] };
export type ExprNode = Condition | ExprGroup;

export const MAX_DEPTH = 3;
export const MAX_NODES = 40;

/** The facts an expression is tested against: the document's amount, discount, date and attributes. */
export type ExprFacts = Pick<
  ApprovalContext,
  "departmentIds" | "branchIds" | "costCenterIds" | "itemGroups" | "partyKeys" | "projectIds" | "overBudget"
> & {
  amount: number;
  discountPct: number | null;
  /** Gap BK-9: how far an exchange rate is from the day's rate (%), on documents that carry one. */
  rateDeviationPct?: number | null;
  docDate: Date | null;
  /** The requester's position and grade (gap AC-5). */
  requesterPositionIds?: readonly string[];
  requesterGradeIds?: readonly string[];
  /** Every field of the document, its lines and its custom fields (gap AC-5); null when unread. */
  document?: DocumentFacts | null;
};

const LIST_KEY: Record<ListField, keyof ExprFacts> = {
  department: "departmentIds",
  branch: "branchIds",
  costCentre: "costCenterIds",
  itemGroup: "itemGroups",
  party: "partyKeys",
  project: "projectIds",
  requesterPosition: "requesterPositionIds",
  requesterGrade: "requesterGradeIds",
};

export const FIELD_LABELS: Record<NumberField | ListField | "docDate" | "budget" | "field", string> = {
  amount: "Amount (AED)",
  discountPct: "Discount %",
  rateDeviationPct: "Rate deviation %",
  docDate: "Document date",
  department: "Department",
  branch: "Yard or site",
  costCentre: "Cost centre",
  itemGroup: "Item group",
  party: "Supplier or customer",
  project: "Project",
  requesterPosition: "Requester's position",
  requesterGrade: "Requester's grade",
  budget: "Budget status",
  field: "Any document field",
};

// ---------------------------------------------------------------- validation

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter dates as a full date.");
const finite = z.number().finite("Enter a number.");
const conditionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("number"),
    field: z.enum(NUMBER_FIELDS),
    op: z.enum(["between", "gte", "gt", "lte", "lt", "eq"]),
    value: finite,
    value2: finite.nullish(),
  }),
  z.object({
    kind: z.literal("date"),
    field: z.literal("docDate"),
    op: z.enum(["between", "onOrAfter", "onOrBefore"]),
    value: day,
    value2: day.nullish(),
  }),
  z.object({
    kind: z.literal("list"),
    field: z.enum(LIST_FIELDS),
    op: z.enum(["in", "notIn"]),
    values: z.array(z.string().trim().min(1).max(120)).min(1, "Choose at least one value.").max(200),
  }),
  z.object({ kind: z.literal("budget"), op: z.literal("is"), value: z.enum(["OVER", "WITHIN", "NONE"]) }),
  fieldConditionSchema,
]);

type Raw = { kind?: unknown; match?: unknown; items?: unknown };

/** Problems with a range: "between" needs both ends in order; a field condition needs its value. */
function rangeProblem(condition: Condition): string | null {
  if (condition.kind === "field") return fieldConditionProblem(condition);
  if (condition.kind === "number" && condition.op === "between") {
    if (condition.value2 === null || condition.value2 === undefined) return "A “between” range needs both amounts.";
    if (condition.value2 < condition.value) return "In a “between” range the first amount must be the smaller one.";
  }
  if (condition.kind === "date" && condition.op === "between") {
    if (!condition.value2) return "A date range needs both dates.";
    if (condition.value2 < condition.value) return "In a date range the first date must be the earlier one.";
  }
  return null;
}

function parseNode(raw: unknown, depth: number, count: { n: number }): ExprNode {
  count.n += 1;
  if (count.n > MAX_NODES) throw new Error(`An expression can have at most ${MAX_NODES} conditions and groups.`);
  const node = raw as Raw;
  if (node?.kind === "group") {
    if (depth >= MAX_DEPTH) throw new Error(`Groups can be nested at most ${MAX_DEPTH} deep.`);
    const match = node.match === "ANY" ? "ANY" : node.match === "ALL" ? "ALL" : null;
    if (!match || !Array.isArray(node.items)) throw new Error("A group needs “all of” or “any of” and its conditions.");
    if (node.items.length === 0) throw new Error("A group has no conditions. Add one or remove the group.");
    return { kind: "group", match, items: node.items.map((item) => parseNode(item, depth + 1, count)) };
  }
  const parsed = conditionSchema.safeParse(raw);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "A condition is incomplete.");
  const problem = rangeProblem(parsed.data);
  if (problem) throw new Error(problem);
  return parsed.data;
}

/**
 * The expression in `raw` checked and cleaned, or null for "no expression" (nothing, or an empty
 * top group). Throws an Error whose message the rule form shows when it is not valid.
 */
export function parseExpression(raw: unknown): ExprGroup | null {
  if (raw === null || raw === undefined) return null;
  const top = raw as Raw;
  if (top.kind === "group" && Array.isArray(top.items) && top.items.length === 0) return null;
  const node = parseNode(raw, 1, { n: 0 });
  return node.kind === "group" ? node : { kind: "group", match: "ALL", items: [node] };
}

/** The expression stored on a rule, or null when there is none or it no longer reads (never throws). */
export function storedExpression(raw: unknown): ExprGroup | null {
  try {
    return parseExpression(raw);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- evaluation

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function numberMet(c: NumberCondition, facts: ExprFacts): boolean {
  const actual =
    c.field === "amount"
      ? facts.amount
      : c.field === "rateDeviationPct"
        ? (facts.rateDeviationPct ?? null)
        : facts.discountPct;
  if (actual === null) return false;
  switch (c.op) {
    case "between":
      return actual >= c.value && actual <= (c.value2 ?? c.value);
    case "gte":
      return actual >= c.value;
    case "gt":
      return actual > c.value;
    case "lte":
      return actual <= c.value;
    case "lt":
      return actual < c.value;
    default:
      return actual === c.value;
  }
}

function dateMet(c: DateCondition, facts: ExprFacts): boolean {
  if (!facts.docDate) return false;
  const actual = isoDay(facts.docDate);
  if (c.op === "onOrAfter") return actual >= c.value;
  if (c.op === "onOrBefore") return actual <= c.value;
  return actual >= c.value && actual <= (c.value2 ?? c.value);
}

function listMet(c: ListCondition, facts: ExprFacts): boolean {
  const actual = (facts[LIST_KEY[c.field]] ?? []) as readonly string[];
  const hit = c.values.some((value) => actual.includes(value));
  return c.op === "in" ? hit : !hit;
}

function budgetMet(c: BudgetCondition, facts: ExprFacts): boolean {
  if (c.value === "NONE") return facts.overBudget === null;
  return facts.overBudget === (c.value === "OVER");
}

export function conditionMet(c: Condition, facts: ExprFacts): boolean {
  if (c.kind === "number") return numberMet(c, facts);
  if (c.kind === "date") return dateMet(c, facts);
  if (c.kind === "list") return listMet(c, facts);
  if (c.kind === "field") return fieldConditionMet(c, facts.document);
  return budgetMet(c, facts);
}

export function nodeMet(node: ExprNode, facts: ExprFacts): boolean {
  if (node.kind !== "group") return conditionMet(node, facts);
  return node.match === "ALL"
    ? node.items.every((item) => nodeMet(item, facts))
    : node.items.some((item) => nodeMet(item, facts));
}

/** How many conditions the expression holds, for ordering rules by how specific they are. */
export function expressionSize(node: ExprNode | null): number {
  if (!node) return 0;
  return node.kind === "group" ? node.items.reduce((total, item) => total + expressionSize(item), 0) : 1;
}

// ---------------------------------------------------------------- words

export type NameLookup = (field: ListField, id: string) => string;

const OP_WORDS: Record<NumberCondition["op"], string> = {
  between: "between",
  gte: "at least",
  gt: "more than",
  lte: "at most",
  lt: "less than",
  eq: "exactly",
};

const num = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function conditionText(c: Condition, names: NameLookup): string {
  if (c.kind === "field") return fieldConditionText(c);
  if (c.kind === "number") {
    const label = FIELD_LABELS[c.field];
    return c.op === "between"
      ? `${label} between ${num(c.value)} and ${num(c.value2 ?? c.value)}`
      : `${label} ${OP_WORDS[c.op]} ${num(c.value)}`;
  }
  if (c.kind === "date") {
    if (c.op === "onOrAfter") return `Document date on or after ${c.value}`;
    if (c.op === "onOrBefore") return `Document date on or before ${c.value}`;
    return `Document date from ${c.value} to ${c.value2 ?? c.value}`;
  }
  if (c.kind === "list") {
    const values = c.values.map((id) => names(c.field, id)).join(" or ");
    return `${FIELD_LABELS[c.field]} ${c.op === "in" ? "is" : "is not"} ${values}`;
  }
  return c.value === "NONE" ? "No budget covers it" : c.value === "OVER" ? "Over budget" : "Within budget";
}

/** The expression in words, e.g. "Amount (AED) between 10,000 and 50,000 and (Department is Factory or Over budget)". */
export function expressionText(node: ExprNode, names: NameLookup, nested = false): string {
  if (node.kind !== "group") return conditionText(node, names);
  const joined = node.items
    .map((item) => expressionText(item, names, true))
    .join(node.match === "ALL" ? " and " : " or ");
  return nested && node.items.length > 1 ? `(${joined})` : joined;
}

/** Why the document does not meet the expression, in words, or [] when it does. */
export function expressionMisses(expr: ExprGroup | null, facts: ExprFacts, names: NameLookup): string[] {
  if (!expr || nodeMet(expr, facts)) return [];
  if (expr.match === "ALL") {
    return expr.items.filter((item) => !nodeMet(item, facts)).map((item) => `not met: ${expressionText(item, names)}`);
  }
  return [`none of these is met: ${expr.items.map((item) => expressionText(item, names)).join("; ")}`];
}
