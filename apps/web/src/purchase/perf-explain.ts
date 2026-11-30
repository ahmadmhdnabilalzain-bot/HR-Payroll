import type { Explanation, ExplainStep } from
  "../components/explain/types";
import type { PerfRow } from "./perf-rows";
import { money, pctText, qtyText, type RepCtx } from "./report-ctx";

/**
 * The working behind each supplier figure: the rule in words and the
 * deliveries or bill lines it is made of. Neutral words only: a count
 * of dates and a difference of prices, never a judgement.
 */
export type PerfFigure = "orders" | "onTime" | "variance" | "spend" |
  "open";

const T = { orders: "rep.px.orders", onTime: "rep.px.onTime",
  variance: "rep.px.variance", spend: "rep.px.spend",
  open: "rep.px.open" } as const;
const R = { orders: "rep.px.ordersRule", onTime: "rep.px.onTimeRule",
  variance: "rep.px.varianceRule", spend: "rep.px.spendRule",
  open: "rep.px.openRule" } as const;

/** The on-time rate in words: "3 of 4 (75.0%)", or "none yet". */
export function onTimeText(c: RepCtx, r: PerfRow): string {
  const bp = r.perf.onTimeBp;
  return bp === null ? c.say("rep.none") : c.say("rep.pOnTime", {
    n: r.perf.onTime, of: r.perf.deliveries, pct: pctText(bp) });
}

export const varianceText = (c: RepCtx, r: PerfRow): string =>
  r.perf.priceVarianceBp === null ? c.say("rep.none")
    : pctText(r.perf.priceVarianceBp, true);

function steps(c: RepCtx, r: PerfRow, f: PerfFigure): ExplainStep[] {
  const money_ = (n: number) => ({ kind: "money" as const,
    fils: money(n) });
  if (f === "onTime") {
    return r.deliveries.map((d) => ({ text: c.say(d.received === null
      ? "rep.px.notYet" : d.late ? "rep.px.late" : "rep.px.inTime", {
      number: d.order.number, promised: c.day(d.promised),
      received: c.day(d.received) }) }));
  }
  if (f === "variance" || f === "spend") {
    const lines: ExplainStep[] = r.prices.map((x) => ({
      text: c.say("rep.px.priceLine", { number: x.order.number,
        invoice: x.invoice, line: x.line, qty: qtyText(x.billedMilli) }),
      op: "add", value: money_(f === "spend" ? x.billed : x.diff) }));
    const total = r.prices.reduce((a, x) =>
      a + (f === "spend" ? x.billed : x.diff), 0);
    return lines.length === 0 ? [] : [...lines, { text: c.say("rep.x.total"),
      op: "total", value: money_(total) }];
  }
  const list = f === "open" ? r.open : r.orders;
  return list.map((o) => ({ text: c.say("rep.px.orderLine", {
    number: o.number, date: c.day(o.terms.deliveryDate) }) }));
}

const orNothing = (c: RepCtx, xs: ExplainStep[]): ExplainStep[] =>
  xs.length === 0 ? [{ text: c.say("rep.x.nothing") }] : xs;

function result(c: RepCtx, r: PerfRow, f: PerfFigure)
  : Explanation["result"]["value"] {
  switch (f) {
    case "orders": return { kind: "count", n: r.orders.length,
      text: String(r.orders.length) };
    case "open": return { kind: "count", n: r.open.length,
      text: String(r.open.length) };
    case "onTime": return { kind: "text", text: onTimeText(c, r) };
    case "variance": return { kind: "money",
      fils: money(r.perf.priceVarianceFils) };
    case "spend": return { kind: "money", fils: money(r.spend) };
  }
}

export function explainPerf(c: RepCtx, r: PerfRow, f: PerfFigure)
  : Explanation {
  const extra = f === "variance" ? [c.say("rep.px.varianceBp", {
    pct: varianceText(c, r) })] : [];
  return {
    id: `purchase:perf:${f}:${r.supplierId}`,
    title: c.say(T[f]), subject: r.name,
    summary: [c.say(R[f]), ...extra].join(" "),
    result: { label: c.say(T[f]), value: result(c, r, f) },
    inputs: r.orders.map((o) => ({ label: o.number, value: {
      kind: "text", text: c.day(o.terms.deliveryDate) },
    from: c.say("rep.x.fromOrder") })),
    rules: [{ text: c.say(R[f]), status: "convention", statusLabel: null,
      citation: c.say("rep.x.cite") }],
    steps: orNothing(c, steps(c, r, f)),
    notComputed: [c.say("rep.px.neutral")],
    scope: c.say("rep.x.scope", { date: c.day(c.today) }),
  };
}
