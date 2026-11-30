import type { Fils } from "@payroll/engine";
import type { Explanation, ExplainRule, ExplainStep }
  from "../components/explain";
import type { Item, Movement } from "./model";
import { avgCost } from "./rules";
import type { Say } from "./words";

/**
 * "How was this worked out" for every stock figure. Nothing is typed
 * in here: each line is a movement that was recorded, in order, and the
 * working adds up to the figure (the panel's own sum check holds it).
 * Texts hold names and counts, never an amount: amounts are values, so
 * Hide amounts masks them.
 */
const f = (n: number): Fils => BigInt(n) as Fils;
const money = (n: number) => ({ kind: "money" as const, fils: f(n) });
const count = (n: number, text: string) => ({ kind: "count" as const, n,
  text });

const RULES = (say: Say): ExplainRule[] => [
  { text: say("x.ruleAvg"), status: "convention", statusLabel: null,
    citation: null },
  { text: say("x.ruleRound"), status: "convention", statusLabel: null,
    citation: null }];

const kindOf = (m: Movement, say: Say): string => say(`x.k.${m.kind}`);

const base = (id: string, say: Say, title: string, subject: string,
  summary: string): Pick<Explanation, "id" | "title" | "subject" |
  "summary" | "rules" | "scope" | "notComputed"> => ({ id, title, subject,
  summary, rules: RULES(say), scope: say("x.scope"),
  notComputed: [say("x.notComputed")] });

/** Units on hand: the movements, in order, added and taken off. */
export function qtyExplanation(say: Say, item: Item,
  moves: readonly Movement[]): Explanation {
  const qty = moves.reduce((n, m) => n + m.dir * m.qty, 0);
  const steps: ExplainStep[] = [...moves.map((m): ExplainStep => ({
    text: `${m.date}: ${kindOf(m, say)}`, op: m.dir === 1 ? "add" : "less",
    value: count(m.qty, say("x.units", { n: m.qty })) })),
  { text: say("x.onHand"), op: "total", value: count(qty,
    say("x.units", { n: qty })) }];
  return { ...base(`stock-qty:${item.id}`, say, say("x.qtyTitle"),
    `${item.code} ${item.name}`, say("x.qtySummary")),
  result: { label: say("x.onHand"), value: count(qty,
    say("x.units", { n: qty })) },
  inputs: [], steps };
}

/** Value on hand: each movement's recorded value, added and taken off. */
export function valueExplanation(say: Say, item: Item,
  moves: readonly Movement[]): Explanation {
  const value = moves.reduce((n, m) => n + m.dir * m.value, 0);
  const steps: ExplainStep[] = [...moves.map((m): ExplainStep => ({
    text: `${m.date}: ${kindOf(m, say)}, ${say("x.units", { n: m.qty })}`,
    op: m.dir === 1 ? "add" : "less", value: money(m.value) })),
  { text: say("x.valueTotal"), op: "total", value: money(value) }];
  return { ...base(`stock-value:${item.id}`, say, say("x.valueTitle"),
    `${item.code} ${item.name}`, say("x.valueSummary")),
  result: { label: say("x.valueTotal"), value: money(value) },
  inputs: [], steps };
}

/** Average cost: the value on hand over the units on hand, half up. */
export function avgExplanation(say: Say, item: Item,
  moves: readonly Movement[]): Explanation {
  const qty = moves.reduce((n, m) => n + m.dir * m.qty, 0);
  const value = moves.reduce((n, m) => n + m.dir * m.value, 0);
  const avg = avgCost({ qty, value });
  return { ...base(`stock-avg:${item.id}`, say, say("x.avgTitle"),
    `${item.code} ${item.name}`, say("x.avgSummary")),
  result: { label: say("x.avgTitle"), value: money(avg) },
  inputs: [{ label: say("x.valueTotal"), value: money(value),
    from: say("x.fromMoves") },
  { label: say("x.onHand"), value: count(qty, say("x.units", { n: qty })),
    from: say("x.fromMoves") }],
  steps: [{ text: say("x.avgStep"), value: money(avg) }] };
}

/** The whole stock: each item's value, added up. */
export function totalExplanation(say: Say, rows: readonly { item: Item;
  value: number }[]): Explanation {
  const total = rows.reduce((n, r) => n + r.value, 0);
  const steps: ExplainStep[] = [...rows.map((r): ExplainStep => ({
    text: `${r.item.code} ${r.item.name}`, op: "add",
    value: money(r.value) })),
  { text: say("x.stockTotal"), op: "total", value: money(total) }];
  return { ...base("stock-total", say, say("x.stockTotal"),
    say("x.company"), say("x.totalSummary")),
  result: { label: say("x.stockTotal"), value: money(total) },
  inputs: [], steps };
}
