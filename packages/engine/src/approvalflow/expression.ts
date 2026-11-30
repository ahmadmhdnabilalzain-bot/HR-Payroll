import { isValidIsoDate } from "../dates";
import type { Fils } from "../money";
import { fieldConditionMet, fieldConditionProblem, readFieldCondition,
  type FieldCondition } from "./fields";
import { MAX_DEPTH, MAX_NODES } from "./rules";
import { flowError, problem, type DocumentFacts, type Problem }
  from "./types";

/**
 * Condition expressions of approval rules: conditions on the amount, the
 * discount and the document date with ranges, on department, branch,
 * cost centre and the like with "is one of" / "is not one of", and on
 * any document field, combined in AND/OR groups up to three deep. It is
 * a data tree, never evaluated as code, so a stored rule cannot run
 * anything: `parseExpression` checks it before saving.
 */
export const NUMBER_FIELDS =
  ["amount", "discountBps", "rateDeviationBps"] as const;
export const LIST_FIELDS = ["department", "branch", "costCentre",
  "itemGroup", "party", "project", "requesterPosition",
  "requesterGrade"] as const;

export type NumberField = (typeof NUMBER_FIELDS)[number];
export type ListField = (typeof LIST_FIELDS)[number];
export type NumberOp = "between" | "gte" | "gt" | "lte" | "lt" | "eq";

/** Amount in whole fils; the two rates in basis points (100 = 1%). */
export interface NumberCondition {
  kind: "number";
  field: NumberField;
  op: NumberOp;
  value: bigint;
  /** Upper end of "between" (inclusive). */
  value2: bigint | null;
}
export interface DateCondition {
  kind: "date";
  field: "docDate";
  op: "between" | "onOrAfter" | "onOrBefore";
  /** yyyy-mm-dd */
  value: string;
  value2: string | null;
}
export interface ListCondition {
  kind: "list";
  field: ListField;
  op: "in" | "notIn";
  values: string[];
}
export interface BudgetCondition {
  kind: "budget";
  op: "is";
  value: "OVER" | "WITHIN" | "NONE";
}
export type Condition = NumberCondition | DateCondition | ListCondition |
  BudgetCondition | FieldCondition;
export interface ExprGroup {
  kind: "group";
  match: "ALL" | "ANY";
  items: ExprNode[];
}
export type ExprNode = Condition | ExprGroup;

/** What an expression is tested against. */
export interface ExprFacts {
  amount: Fils;
  discountBps: number | null;
  rateDeviationBps?: number | null | undefined;
  /** ISO date. */
  docDate: string | null;
  lists: Partial<Record<ListField, readonly string[]>>;
  /** null: no budget covers the document. */
  overBudget: boolean | null;
  document?: DocumentFacts | null | undefined;
}

type Raw = Record<string, unknown>;
const NUMBER_OPS = ["between", "gte", "gt", "lte", "lt", "eq"];
const DATE_OPS = ["between", "onOrAfter", "onOrBefore"];
const shape = () => flowError(problem("EXPR_CONDITION_SHAPE"));

function big(v: unknown): bigint {
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  if (typeof v === "string" && /^-?\d{1,18}$/.test(v)) return BigInt(v);
  throw flowError(problem("EXPR_NUMBER"));
}

function parseNumber(r: Raw): NumberCondition {
  if (!NUMBER_FIELDS.includes(r.field as NumberField)) throw shape();
  if (!NUMBER_OPS.includes(r.op as string)) throw shape();
  const value = big(r.value);
  const none = r.value2 === undefined || r.value2 === null;
  const value2 = none ? null : big(r.value2);
  if (r.op === "between") {
    if (value2 === null) throw flowError(problem("EXPR_RANGE_NEEDED"));
    if (value2 < value) throw flowError(problem("EXPR_RANGE_ORDER"));
  }
  return { kind: "number", field: r.field as NumberField,
    op: r.op as NumberOp, value, value2 };
}

const day = (v: unknown): string => {
  if (typeof v === "string" && isValidIsoDate(v)) return v;
  throw flowError(problem("EXPR_DATE"));
};

function parseDate(r: Raw): DateCondition {
  if (r.field !== "docDate" || !DATE_OPS.includes(r.op as string)) {
    throw shape();
  }
  const value = day(r.value);
  const none = r.value2 === undefined || r.value2 === null;
  const value2 = none ? null : day(r.value2);
  if (r.op === "between") {
    if (value2 === null) throw flowError(problem("EXPR_DATE_RANGE_NEEDED"));
    if (value2 < value) throw flowError(problem("EXPR_DATE_ORDER"));
  }
  return { kind: "date", field: "docDate",
    op: r.op as DateCondition["op"], value, value2 };
}

function parseList(r: Raw): ListCondition {
  if (!LIST_FIELDS.includes(r.field as ListField)) throw shape();
  if (r.op !== "in" && r.op !== "notIn") throw shape();
  const v = r.values;
  if (!Array.isArray(v) || v.length === 0) {
    throw flowError(problem("EXPR_LIST_EMPTY"));
  }
  const ok = v.length <= 200 && v.every((x) =>
    typeof x === "string" && x.trim() !== "" && x.length <= 120);
  if (!ok) throw shape();
  return { kind: "list", field: r.field as ListField, op: r.op,
    values: v.map((x) => String(x).trim()) };
}

function parseCondition(r: Raw): Condition {
  if (r.kind === "number") return parseNumber(r);
  if (r.kind === "date") return parseDate(r);
  if (r.kind === "list") return parseList(r);
  if (r.kind === "budget") {
    const ok = r.op === "is" &&
      ["OVER", "WITHIN", "NONE"].includes(r.value as string);
    if (!ok) throw shape();
    return { kind: "budget", op: "is", value: r.value as "OVER" };
  }
  if (r.kind !== "field") throw shape();
  const c = readFieldCondition(r);
  const p: Problem | null = fieldConditionProblem(c);
  if (p) throw flowError(p);
  return c;
}

function parseNode(raw: unknown, depth: number, n: { n: number }): ExprNode {
  n.n += 1;
  if (n.n > MAX_NODES) {
    throw flowError(problem("EXPR_TOO_MANY", { max: String(MAX_NODES) }));
  }
  if (typeof raw !== "object" || raw === null) throw shape();
  const node = raw as Raw;
  if (node.kind !== "group") return parseCondition(node);
  if (depth >= MAX_DEPTH) {
    throw flowError(problem("EXPR_TOO_DEEP", { max: String(MAX_DEPTH) }));
  }
  const match = node.match === "ANY" ? "ANY" : node.match === "ALL"
    ? "ALL" : null;
  if (!match || !Array.isArray(node.items)) {
    throw flowError(problem("EXPR_GROUP_SHAPE"));
  }
  if (node.items.length === 0) throw flowError(problem("EXPR_GROUP_EMPTY"));
  return { kind: "group", match,
    items: node.items.map((i) => parseNode(i, depth + 1, n)) };
}

/**
 * The expression in `raw` checked and cleaned, or null for "no
 * expression" (nothing, or an empty top group). Throws an EngineError
 * whose code names the problem when it is not valid.
 */
export function parseExpression(raw: unknown): ExprGroup | null {
  if (raw === null || raw === undefined) return null;
  const top = raw as Raw;
  const items = top.items;
  if (top.kind === "group" && Array.isArray(items) && items.length === 0) {
    return null;
  }
  const node = parseNode(raw, 1, { n: 0 });
  return node.kind === "group" ? node
    : { kind: "group", match: "ALL", items: [node] };
}

/** The stored expression, or null when none or unreadable (no throw). */
export function storedExpression(raw: unknown): ExprGroup | null {
  try {
    return parseExpression(raw);
  } catch {
    return null;
  }
}

function numberMet(c: NumberCondition, facts: ExprFacts): boolean {
  const raw = c.field === "amount" ? facts.amount
    : c.field === "discountBps" ? facts.discountBps
      : (facts.rateDeviationBps ?? null);
  if (raw === null) return false;
  const actual = BigInt(raw);
  const high = c.value2 ?? c.value;
  if (c.op === "between") return actual >= c.value && actual <= high;
  if (c.op === "gte") return actual >= c.value;
  if (c.op === "gt") return actual > c.value;
  if (c.op === "lte") return actual <= c.value;
  return c.op === "lt" ? actual < c.value : actual === c.value;
}

function dateMet(c: DateCondition, facts: ExprFacts): boolean {
  const actual = facts.docDate;
  if (!actual) return false;
  if (c.op === "onOrAfter") return actual >= c.value;
  if (c.op === "onOrBefore") return actual <= c.value;
  return actual >= c.value && actual <= (c.value2 ?? c.value);
}

function budgetMet(c: BudgetCondition, facts: ExprFacts): boolean {
  if (c.value === "NONE") return facts.overBudget === null;
  return facts.overBudget === (c.value === "OVER");
}

export function conditionMet(c: Condition, facts: ExprFacts): boolean {
  if (c.kind === "number") return numberMet(c, facts);
  if (c.kind === "date") return dateMet(c, facts);
  if (c.kind === "field") return fieldConditionMet(c, facts.document);
  if (c.kind === "budget") return budgetMet(c, facts);
  const actual = facts.lists[c.field] ?? [];
  const hit = c.values.some((value) => actual.includes(value));
  return c.op === "in" ? hit : !hit;
}

export function nodeMet(node: ExprNode, facts: ExprFacts): boolean {
  if (node.kind !== "group") return conditionMet(node, facts);
  return node.match === "ALL"
    ? node.items.every((item) => nodeMet(item, facts))
    : node.items.some((item) => nodeMet(item, facts));
}

/** How many conditions it holds, to order rules by how specific. */
export function expressionSize(node: ExprNode | null): number {
  if (!node) return 0;
  if (node.kind !== "group") return 1;
  return node.items.reduce((total, i) => total + expressionSize(i), 0);
}
