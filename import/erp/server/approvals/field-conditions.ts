/**
 * Conditions on any field of the document being approved (gap AC-5, Oracle BPM business-object
 * conditions): a header field ("Payment terms days is more than 60"), a line field tested on any line,
 * on every line or on the lines' total ("Total of the lines' quantity is at least 1,000"), or a custom
 * field of the document or of its customer, supplier or project. Pure, so the rules are unit-tested;
 * doc-fields.ts reads the document.
 */
import { z } from "zod";

export type FieldKind = "number" | "text" | "date" | "boolean";
export type FieldValue = string | number | boolean | null;
export type DocumentFacts = {
  doc: Record<string, FieldValue>;
  lines: Array<Record<string, FieldValue>>;
  /** By custom field id. */
  custom: Record<string, FieldValue>;
};

export const FIELD_OPS = [
  "eq",
  "ne",
  "gt",
  "gte",
  "lt",
  "lte",
  "between",
  "contains",
  "in",
  "notIn",
  "empty",
  "notEmpty",
] as const;
export type FieldOp = (typeof FIELD_OPS)[number];

export type FieldCondition = {
  kind: "field";
  scope: "doc" | "line" | "custom";
  /** The field's name on the document or line, or the custom field's id. */
  name: string;
  /** The field's name as shown when the rule was saved. */
  label?: string | null;
  op: FieldOp;
  value?: string | number | boolean | null;
  value2?: string | number | null;
  values?: string[];
  /** Line fields: met on any line, on every line, or by the lines' total (numbers). */
  quantifier?: "any" | "all" | "sum";
};

const scalar = z.union([z.number().finite(), z.string().trim().max(200), z.boolean()]);

export const fieldConditionSchema = z.object({
  kind: z.literal("field"),
  scope: z.enum(["doc", "line", "custom"]),
  name: z.string().regex(/^[A-Za-z0-9_]{1,60}$/, "Choose the field the condition tests."),
  label: z.string().trim().max(120).nullish(),
  op: z.enum(FIELD_OPS),
  value: scalar.nullish(),
  value2: z.union([z.number().finite(), z.string().trim().max(200)]).nullish(),
  values: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
  quantifier: z.enum(["any", "all", "sum"]).optional(),
});

/** Why a field condition is incomplete, or null. */
export function fieldConditionProblem(c: FieldCondition): string | null {
  const needsValue = !["empty", "notEmpty", "in", "notIn"].includes(c.op);
  if (needsValue && (c.value === null || c.value === undefined || c.value === ""))
    return "Give the value the field is compared with.";
  if ((c.op === "in" || c.op === "notIn") && !(c.values ?? []).length) return "List at least one value.";
  if (c.op === "between" && (c.value2 === null || c.value2 === undefined || c.value2 === ""))
    return "A “between” range needs both ends.";
  if (c.quantifier === "sum" && c.scope !== "line") return "Only line fields can be totalled.";
  return null;
}

const blank = (v: FieldValue | undefined) => v === null || v === undefined || v === "";
const lower = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase();

function ordered(actual: FieldValue, expected: unknown): number | null {
  if (typeof actual === "number") {
    const other = Number(expected);
    return Number.isFinite(other) ? actual - other : null;
  }
  if (typeof actual === "string") return actual.localeCompare(String(expected ?? ""));
  return null;
}

/** "is", "is not", "one of", "none of" and "contains" on a value that is there. */
function equalityMeets(actual: string | number | boolean, c: FieldCondition): boolean | null {
  if (c.op === "in" || c.op === "notIn") {
    const hit = (c.values ?? []).some((v) => lower(v) === lower(actual));
    return c.op === "in" ? hit : !hit;
  }
  if (c.op === "contains") return lower(actual).includes(lower(c.value));
  if (c.op !== "eq" && c.op !== "ne") return null;
  const same = typeof actual === "number" ? actual === Number(c.value) : lower(actual) === lower(c.value);
  return c.op === "eq" ? same : !same;
}

/** "more than", "at least", "less than", "at most" and "between" on a number or a date. */
function rangeMeets(actual: FieldValue, c: FieldCondition): boolean {
  const low = ordered(actual, c.value);
  if (low === null) return false;
  if (c.op === "between") {
    const high = ordered(actual, c.value2);
    return high !== null && low >= 0 && high <= 0;
  }
  return c.op === "gt" ? low > 0 : c.op === "gte" ? low >= 0 : c.op === "lt" ? low < 0 : low <= 0;
}

/** One value against the condition. */
export function valueMeets(actual: FieldValue | undefined, c: FieldCondition): boolean {
  if (c.op === "empty") return blank(actual);
  if (c.op === "notEmpty") return !blank(actual);
  if (actual === undefined || actual === null) return c.op === "ne" || c.op === "notIn";
  return equalityMeets(actual, c) ?? rangeMeets(actual, c);
}

/** True when the document meets the condition. A document that could not be read meets none. */
export function fieldConditionMet(c: FieldCondition, facts: DocumentFacts | null | undefined): boolean {
  if (!facts) return false;
  if (c.scope === "doc") return valueMeets(facts.doc[c.name], c);
  if (c.scope === "custom") return valueMeets(facts.custom[c.name], c);
  const values = facts.lines.map((line) => line[c.name]);
  if (c.quantifier === "sum") {
    const total = values.reduce<number>((acc, v) => acc + (typeof v === "number" ? v : 0), 0);
    return valueMeets(total, c);
  }
  if (values.length === 0) return false;
  return c.quantifier === "all" ? values.every((v) => valueMeets(v, c)) : values.some((v) => valueMeets(v, c));
}

const OP_TEXT: Record<FieldOp, string> = {
  eq: "is",
  ne: "is not",
  gt: "is more than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  between: "is between",
  contains: "contains",
  in: "is one of",
  notIn: "is none of",
  empty: "is empty",
  notEmpty: "is filled in",
};

/** A field name as words: "paymentTermDays" → "payment term days". */
export function fieldWords(name: string): string {
  return name
    .replace(/Id$/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase();
}

/** The condition in words, e.g. "Any line's quantity is more than 500". */
export function fieldConditionText(c: FieldCondition): string {
  const name = c.label || fieldWords(c.name);
  const subject =
    c.scope === "line"
      ? c.quantifier === "sum"
        ? `Total of the lines' ${name}`
        : `${c.quantifier === "all" ? "Every" : "Any"} line's ${name}`
      : `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  if (c.op === "empty" || c.op === "notEmpty") return `${subject} ${OP_TEXT[c.op]}`;
  if (c.op === "in" || c.op === "notIn") return `${subject} ${OP_TEXT[c.op]} ${(c.values ?? []).join(", ")}`;
  if (c.op === "between") return `${subject} is between ${c.value} and ${c.value2}`;
  return `${subject} ${OP_TEXT[c.op]} ${c.value}`;
}
