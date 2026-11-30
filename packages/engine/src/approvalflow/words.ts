import { EngineError } from "../errors";
import { formatAed, type Fils } from "../money";
import type { BulkOutcome } from "./bulk";
import { bulkCounts } from "./bulk";
import type { ChainLevel } from "./chain";
import { fieldWords, type FieldCondition } from "./fields";
import { nodeMet, type Condition, type ExprFacts, type ExprGroup,
  type ExprNode, type ListField } from "./expression";
import { say } from "./messages";
import type { ResolvedSubStep } from "./subchains";
import type { Lang, Problem } from "./types";

/** The words for what the engine returns: problems, rules, levels. */
export type NameLookup = (field: ListField, id: string) => string;

export function problemText(lang: Lang, p: Problem): string {
  return say(lang, `problem.${p.code}`, p.params);
}

/** The text of an EngineError raised by this engine. */
export function errorText(lang: Lang, e: EngineError): string {
  return say(lang, `problem.${e.code}`, e.detail);
}

/** Basis points as a percentage, in integer arithmetic. */
function bpsText(bps: bigint): string {
  const neg = bps < 0n;
  const abs = neg ? -bps : bps;
  const rest = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}${abs / 100n}.${rest}%`;
}

function numberText(field: string, v: bigint): string {
  return field === "amount" ? formatAed(v as Fils) : bpsText(v);
}

function fieldText(c: FieldCondition, lang: Lang): string {
  const name = c.label || fieldWords(c.name);
  const subject = c.scope !== "line"
    ? `${name.charAt(0).toUpperCase()}${name.slice(1)}`
    : say(lang, `subject.${c.quantifier ?? "any"}`, { name });
  const op = say(lang, `op.${c.op}`);
  if (c.op === "empty" || c.op === "notEmpty") {
    return say(lang, "text.empty", { subject, op });
  }
  if (c.op === "in" || c.op === "notIn") {
    return say(lang, "text.cond",
      { subject, op, value: (c.values ?? []).join(", ") });
  }
  if (c.op === "between") {
    return say(lang, "text.between",
      { subject, a: String(c.value), b: String(c.value2) });
  }
  return say(lang, "text.cond", { subject, op, value: String(c.value) });
}

export function conditionText(
  c: Condition,
  names: NameLookup,
  lang: Lang = "en",
): string {
  if (c.kind === "field") return fieldText(c, lang);
  if (c.kind === "budget") return say(lang, `text.budget${c.value}`);
  if (c.kind === "number") {
    const field = say(lang, `field.${c.field}`);
    const a = numberText(c.field, c.value);
    if (c.op === "between") {
      const b = numberText(c.field, c.value2 ?? c.value);
      return say(lang, "text.numBetween", { field, a, b });
    }
    return say(lang, "text.num",
      { field, op: say(lang, `num.${c.op}`), value: a });
  }
  if (c.kind === "date") {
    if (c.op === "onOrAfter") {
      return say(lang, "text.onOrAfter", { value: c.value });
    }
    if (c.op === "onOrBefore") {
      return say(lang, "text.onOrBefore", { value: c.value });
    }
    return say(lang, "text.dateRange",
      { a: c.value, b: c.value2 ?? c.value });
  }
  const join = say(lang, "text.or");
  const values = c.values.map((id) => names(c.field, id)).join(join);
  const key = c.op === "in" ? "text.listIs" : "text.listIsNot";
  return say(lang, key, { field: say(lang, `field.${c.field}`), values });
}

/** The expression in words, groups in brackets when nested. */
export function expressionText(
  node: ExprNode,
  names: NameLookup,
  lang: Lang = "en",
  nested = false,
): string {
  if (node.kind !== "group") return conditionText(node, names, lang);
  const joiner = say(lang, node.match === "ALL" ? "text.and" : "text.or");
  const joined = node.items
    .map((i) => expressionText(i, names, lang, true)).join(joiner);
  return nested && node.items.length > 1 ? `(${joined})` : joined;
}

/** Why the document does not meet the expression, or [] when it does. */
export function expressionMisses(
  expr: ExprGroup | null,
  facts: ExprFacts,
  names: NameLookup,
  lang: Lang = "en",
): string[] {
  if (!expr || nodeMet(expr, facts)) return [];
  if (expr.match === "ALL") {
    return expr.items.filter((i) => !nodeMet(i, facts)).map((i) =>
      say(lang, "miss.notMet", { text: expressionText(i, names, lang) }));
  }
  const text = expr.items.map((i) => expressionText(i, names, lang))
    .join("; ");
  return [say(lang, "miss.none", { text })];
}

/** A routed level (or step) as a label; `nameOf` gives a person's name. */
export function levelLabel(
  level: Pick<ChainLevel | ResolvedSubStep, "name" | "person" | "up" |
    "note">,
  lang: Lang = "en",
  nameOf: (userId: string) => string = (id) => id,
): string {
  const name = level.name;
  if (level.note === "NO_MANAGER") return say(lang, "level.noManager",
    { name });
  if (level.note === "NO_LIMIT_MANAGER") return say(lang, "level.noLimit",
    { name });
  const upText = level.up ? say(lang, "level.up",
    { name, n: String(level.up) }) : name;
  return level.person ? say(lang, "level.person",
    { name: upText, person: nameOf(level.person) }) : upText;
}

/** "Signed off 2 of 3. Not signed off: JV-9 (reason)". */
export function bulkSummary(
  outcomes: readonly BulkOutcome[],
  lang: Lang = "en",
): string {
  const { done, total, refused } = bulkCounts(outcomes);
  const head = { done: String(done), total: String(total) };
  if (refused.length === 0) return say(lang, "bulk.summary", head);
  const list = refused.map((o) => say(lang, "bulk.item", { ref: o.ref,
    reason: o.reason ? problemText(lang, o.reason) : "-" })).join("; ");
  return say(lang, "bulk.summaryRefused", { ...head, list });
}
