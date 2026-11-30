import { flowError, problem, type DocumentFacts, type FieldValue,
  type Problem } from "./types";

/**
 * Conditions on any field of the document: a header field, a line field
 * tested on any line, on every line or on the lines' total, or a custom
 * field. Pure; the caller reads the document into DocumentFacts.
 */
export const FIELD_OPS = ["eq", "ne", "gt", "gte", "lt", "lte", "between",
  "contains", "in", "notIn", "empty", "notEmpty"] as const;
export type FieldOp = (typeof FIELD_OPS)[number];

export interface FieldCondition {
  kind: "field";
  scope: "doc" | "line" | "custom";
  /** The field's name on the document or line, or the custom field id. */
  name: string;
  /** The field's name as shown when the rule was saved. */
  label?: string | null | undefined;
  op: FieldOp;
  value?: string | number | boolean | null | undefined;
  value2?: string | number | null | undefined;
  values?: string[] | undefined;
  /** Line fields: any line, every line, or the lines' total. */
  quantifier?: "any" | "all" | "sum" | undefined;
}

/** Why a field condition is incomplete, or null. */
export function fieldConditionProblem(c: FieldCondition): Problem | null {
  const listOp = c.op === "in" || c.op === "notIn";
  const needsValue = !listOp && c.op !== "empty" && c.op !== "notEmpty";
  const none = c.value === null || c.value === undefined || c.value === "";
  if (needsValue && none) return problem("FIELD_VALUE_NEEDED");
  if (listOp && (c.values ?? []).length === 0) {
    return problem("FIELD_LIST_NEEDED");
  }
  const no2 = c.value2 === null || c.value2 === undefined || c.value2 === "";
  if (c.op === "between" && no2) return problem("FIELD_RANGE_NEEDED");
  if (c.quantifier === "sum" && c.scope !== "line") {
    return problem("FIELD_SUM_LINE_ONLY");
  }
  return null;
}

const blank = (v: FieldValue | undefined) =>
  v === null || v === undefined || v === "";
const lower = (v: unknown) => String(v ?? "").trim().toLowerCase();

/** Negative, zero or positive; null when the two cannot be ordered. */
function ordered(actual: FieldValue, expected: unknown): number | null {
  if (typeof actual === "number") {
    const other = Number(expected);
    return Number.isFinite(other) ? actual - other : null;
  }
  if (typeof actual === "string") {
    const other = String(expected ?? "");
    return actual < other ? -1 : actual > other ? 1 : 0;
  }
  return null;
}

/** "is", "is not", "one of", "none of", "contains" on a present value. */
function equalityMeets(
  actual: string | number | boolean,
  c: FieldCondition,
): boolean | null {
  if (c.op === "in" || c.op === "notIn") {
    const hit = (c.values ?? []).some((v) => lower(v) === lower(actual));
    return c.op === "in" ? hit : !hit;
  }
  if (c.op === "contains") return lower(actual).includes(lower(c.value));
  if (c.op !== "eq" && c.op !== "ne") return null;
  const same = typeof actual === "number"
    ? actual === Number(c.value) : lower(actual) === lower(c.value);
  return c.op === "eq" ? same : !same;
}

/** Greater, at least, less, at most and between, on a number or date. */
function rangeMeets(actual: FieldValue, c: FieldCondition): boolean {
  const low = ordered(actual, c.value);
  if (low === null) return false;
  if (c.op === "between") {
    const high = ordered(actual, c.value2);
    return high !== null && low >= 0 && high <= 0;
  }
  if (c.op === "gt") return low > 0;
  if (c.op === "gte") return low >= 0;
  return c.op === "lt" ? low < 0 : low <= 0;
}

/** One value against the condition. */
export function valueMeets(
  actual: FieldValue | undefined,
  c: FieldCondition,
): boolean {
  if (c.op === "empty") return blank(actual);
  if (c.op === "notEmpty") return !blank(actual);
  if (actual === undefined || actual === null) {
    return c.op === "ne" || c.op === "notIn";
  }
  return equalityMeets(actual, c) ?? rangeMeets(actual, c);
}

/** True when the document meets it. An unread document meets none. */
export function fieldConditionMet(
  c: FieldCondition,
  facts: DocumentFacts | null | undefined,
): boolean {
  if (!facts) return false;
  if (c.scope === "doc") return valueMeets(facts.doc[c.name], c);
  if (c.scope === "custom") return valueMeets(facts.custom[c.name], c);
  const values = facts.lines.map((line) => line[c.name]);
  if (c.quantifier === "sum") {
    const total = values.reduce<number>(
      (acc, v) => acc + (typeof v === "number" ? v : 0), 0);
    return valueMeets(total, c);
  }
  if (values.length === 0) return false;
  return c.quantifier === "all"
    ? values.every((v) => valueMeets(v, c))
    : values.some((v) => valueMeets(v, c));
}

/** A field name as words: "paymentTermDays" becomes "payment term days". */
export function fieldWords(name: string): string {
  return name.replace(/Id$/, "").replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase();
}

const NAME = /^[A-Za-z0-9_]{1,60}$/;
const isScalar = (v: unknown) =>
  typeof v === "string" || typeof v === "boolean" ||
  (typeof v === "number" && Number.isFinite(v));

/** A stored field condition checked and cleaned; throws EngineError. */
export function readFieldCondition(raw: Record<string, unknown>)
  : FieldCondition {
  const bad = flowError(problem("EXPR_CONDITION_SHAPE"));
  const { scope, name, op, value, value2, values, quantifier } = raw;
  if (scope !== "doc" && scope !== "line" && scope !== "custom") throw bad;
  if (typeof name !== "string" || !NAME.test(name)) throw bad;
  if (!FIELD_OPS.includes(op as FieldOp)) throw bad;
  if (value !== undefined && value !== null && !isScalar(value)) throw bad;
  if (value2 !== undefined && value2 !== null && !isScalar(value2)) {
    throw bad;
  }
  if (values !== undefined && !(Array.isArray(values) &&
    values.length <= 100 && values.every((v) => typeof v === "string"))) {
    throw bad;
  }
  if (quantifier !== undefined &&
    !["any", "all", "sum"].includes(quantifier as string)) throw bad;
  const label = typeof raw.label === "string" ? raw.label.slice(0, 120)
    : null;
  return { kind: "field", scope, name, label, op: op as FieldOp,
    value: value as FieldCondition["value"],
    value2: value2 as FieldCondition["value2"],
    values: values as string[] | undefined,
    quantifier: quantifier as FieldCondition["quantifier"] };
}
