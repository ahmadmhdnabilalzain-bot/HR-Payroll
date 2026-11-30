import type { Fils } from "@payroll/engine";
import type { Explanation, ExplainRule, ExplainStep }
  from "../components/explain";
import type { Item, Movement, Transfer } from "./model";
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

const place = (item: Item, label: string): string =>
  `${item.code} ${item.name}, ${label}`;

/** Units of one item at one place: that place's movements, in order. */
export function placeQtyExplanation(say: Say, item: Item,
  placeLabel: string, moves: readonly Movement[]): Explanation {
  const e = qtyExplanation(say, item, moves);
  return { ...e, id: `stock-qty:${item.id}:${placeLabel}`,
    subject: place(item, placeLabel) };
}

/** Value of one item at one place: each stored movement value. */
export function placeValueExplanation(say: Say, item: Item,
  placeLabel: string, moves: readonly Movement[]): Explanation {
  const e = valueExplanation(say, item, moves);
  return { ...e, id: `stock-value:${item.id}:${placeLabel}`,
    subject: place(item, placeLabel) };
}

/** Average cost of one item at one place (not across places). */
export function placeAvgExplanation(say: Say, item: Item,
  placeLabel: string, moves: readonly Movement[]): Explanation {
  const e = avgExplanation(say, item, moves);
  return { ...e, id: `stock-avg:${item.id}:${placeLabel}`,
    subject: place(item, placeLabel) };
}

/** Stock in transit: each transfer's value, the one it left with. */
export function transitExplanation(say: Say,
  transfers: readonly Transfer[]): Explanation {
  const total = transfers.reduce((n, x) => n + x.value, 0);
  const steps: ExplainStep[] = [...transfers.map((x): ExplainStep => ({
    text: say("rep.xferStep", { id: x.id.toUpperCase(), day: x.date,
      n: x.qty }), op: "add", value: money(x.value) })),
  { text: say("rep.inTransit"), op: "total", value: money(total) }];
  return { ...base(`stock-transit:${transfers.map((x) => x.id).join(",")}`,
    say, say("rep.transitTitle"), say("rep.inTransit"),
    say("rep.transitSummary")),
  result: { label: say("rep.inTransit"), value: money(total) },
  inputs: [], steps };
}

/** A figure that is the sum of lines (places, items, transfers): each
 * line's stored value, added up. Names and counts only in the text. */
export function sumValueExplanation(say: Say, id: string, subject: string,
  lines: readonly { label: string; value: number }[]): Explanation {
  const total = lines.reduce((n, l) => n + l.value, 0);
  const steps: ExplainStep[] = [...lines.map((l): ExplainStep => ({
    text: l.label, op: "add", value: money(l.value) })),
  { text: say("x.stockTotal"), op: "total", value: money(total) }];
  return { ...base(id, say, say("x.valueTitle"), subject,
    say("rep.sumSummary")),
  result: { label: say("x.stockTotal"), value: money(total) },
  inputs: [], steps };
}

/** Units that are the sum of lines, added up. */
export function sumUnitsExplanation(say: Say, id: string, subject: string,
  lines: readonly { label: string; n: number }[]): Explanation {
  const total = lines.reduce((n, l) => n + l.n, 0);
  const steps: ExplainStep[] = [...lines.map((l): ExplainStep => ({
    text: l.label, op: "add", value: count(l.n,
      say("x.units", { n: l.n })) })),
  { text: say("x.onHand"), op: "total", value: count(total,
    say("x.units", { n: total })) }];
  return { ...base(id, say, say("x.qtyTitle"), subject,
    say("rep.unitsSummary")),
  result: { label: say("x.onHand"), value: count(total,
    say("x.units", { n: total })) },
  inputs: [], steps };
}

/** A count line's variance value: counted less what was frozen, at the
 * item's cost, as the close recorded it. NOT counted less what the
 * system holds now (movements since the freeze are not a variance). */
export function varianceExplanation(say: Say, item: Item, countId: string,
  line: { snap: number; counted: number; since: number; variance: number;
    value: number }): Explanation {
  const u = (n: number) => count(n, say("x.units", { n }));
  return { ...base(`stock-variance:${countId}:${item.id}`, say,
    say("rep.varTitle"), `${item.code} ${item.name}`,
    say("rep.varSummary")), notComputed: [say("rep.varNot")],
  result: { label: say("rep.varValue"), value: money(line.value) },
  inputs: [{ label: say("rep.varFrozen"), value: u(line.snap),
    from: countId.toUpperCase() },
  { label: say("rep.varCounted"), value: u(line.counted),
    from: countId.toUpperCase() },
  { label: say("rep.varSince"), value: u(line.since),
    from: say("x.fromMoves") },
  { label: say("rep.varUnits"), value: u(line.variance),
    from: say("rep.varDiff") }],
  steps: [{ text: say("rep.varStep"), value: money(line.value) }] };
}
