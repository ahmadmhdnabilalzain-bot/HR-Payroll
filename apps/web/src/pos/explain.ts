import { fils } from "@payroll/engine";
import {
  money,
  text,
  type Explanation,
  type ExplainStep,
  type SourceStatus,
} from "../components/explain/types";
import type { Fils } from "./model";
import type { Stats } from "./world";
import { pct, rateSource } from "./vat";
import type { Say } from "./words";

/**
 * The working behind every till figure, for the explain drawer: the VAT
 * (the engine's rate on the date and the rule pack's own source), a
 * total, the cash a drawer should hold, the variance on a count, a day's
 * takings. Text is in the reader's language; money stays in fils for
 * <Money/>.
 */
const m = (n: Fils) => money(fils(BigInt(n)));

const STATUS: Record<string, SourceStatus> = { official: "official",
  secondary: "secondary", convention: "convention" };

function rateRule(date: string, say: Say): Explanation["rules"] {
  const r = rateSource(date);
  if (r === null) return [];
  return [{ text: say("ex.rateRule", { rate: pct(r.bps), pack: r.pack }),
    status: STATUS[r.status] ?? "unsourced", statusLabel: null,
    citation: r.note === "" ? null : `${r.note}. ${r.url}` }];
}

/** The rounding rule, said once, on every figure that uses it. */
const roundRule = (say: Say): Explanation["rules"] => [{
  text: say("ex.roundRule"), status: "convention", statusLabel: null,
  citation: null }];

export interface Money3 { subtotal: Fils; lineDisc: Fils; saleDisc: Fils;
  net: Fils; vat: Fils; total: Fils }

/** A sale's VAT: the engine's rate on the date, rounded once. */
export function vatExplain(id: string, subject: string, t: Money3,
  date: string, say: Say): Explanation {
  const r = rateSource(date);
  return { id: `pos-vat:${id}`, title: say("ex.vatTitle"), subject,
    summary: say("ex.vatSummary"), result: { label: say("t.vat"),
      value: m(t.vat) },
    inputs: [{ label: say("t.net"), value: m(t.net),
      from: say("ex.fromLines") }, { label: say("ex.rate"),
      value: text(r === null ? "-" : pct(r.bps)),
      from: r === null ? say("ex.fromPack") : r.note || say("ex.fromPack") }],
    rules: [...rateRule(date, say), ...roundRule(say)],
    steps: [{ text: say("t.net"), value: m(t.net), op: "add" },
      { text: say("t.vat"), value: m(t.vat), op: "total" }],
    notComputed: [say("ex.notSent")], scope: say("ex.scope") };
}

/** A sale's total: the lines, the discounts, the VAT. */
export function totalExplain(id: string, subject: string, t: Money3,
  date: string, say: Say): Explanation {
  const steps: ExplainStep[] = [
    { text: say("t.subtotal"), value: m(t.subtotal), op: "add" },
    { text: say("t.lineDisc"), value: m(t.lineDisc), op: "less" },
    { text: say("t.saleDisc"), value: m(t.saleDisc), op: "less" },
    { text: say("t.net"), value: m(t.net), op: "total" },
    { text: say("t.vat"), value: m(t.vat), op: "add" },
    { text: say("t.total"), value: m(t.total), op: "total" }];
  return { id: `pos-total:${id}`, title: say("ex.totalTitle"), subject,
    summary: say("ex.totalSummary"), result: { label: say("t.total"),
      value: m(t.total) }, inputs: [{ label: say("t.subtotal"),
      value: m(t.subtotal), from: say("ex.fromPrices") }],
    rules: [...rateRule(date, say), ...roundRule(say)], steps,
    notComputed: [], scope: say("ex.scope") };
}

/** The cash a drawer should hold: float, cash in, cash back out. */
export function expectedExplain(id: string, subject: string, float: Fils,
  st: Stats, say: Say): Explanation {
  return { id: `pos-expected:${id}`, title: say("ex.expTitle"), subject,
    summary: say("ex.expSummary"), result: { label: say("sh.expected"),
      value: m(st.expected) },
    inputs: [{ label: say("sh.float"), value: m(float),
      from: say("ex.fromCount") }, { label: say("sh.cashSales"),
      value: m(st.cashSales), from: say("ex.fromReceipts") }],
    rules: [], steps: [
      { text: say("sh.float"), value: m(float), op: "add" },
      { text: say("sh.cashSales"), value: m(st.cashSales), op: "add" },
      { text: say("sh.cashRefunds"), value: m(st.cashRefunds),
        op: "less" },
      { text: say("sh.expected"), value: m(st.expected), op: "total" }],
    notComputed: [say("ex.cardNot")], scope: say("ex.scope") };
}

/** Counted less expected: short is negative, over is positive. */
export function varianceExplain(id: string, subject: string,
  counted: Fils, expected: Fils, say: Say): Explanation {
  const v = counted - expected;
  return { id: `pos-variance:${id}`, title: say("ex.varTitle"), subject,
    summary: say("ex.varSummary"), result: { label: say("sh.variance"),
      value: m(v) },
    inputs: [{ label: say("sh.counted"), value: m(counted),
      from: say("ex.fromCount") }, { label: say("sh.expected"),
      value: m(expected), from: say("ex.fromReceipts") }],
    rules: [], steps: [
      { text: say("sh.counted"), value: m(counted), op: "add" },
      { text: say("sh.expected"), value: m(expected), op: "less" },
      { text: say("sh.variance"), value: m(v), op: "total" }],
    notComputed: [], scope: say("ex.scope") };
}

/** A day's takings: what the sales add up to, by how they were paid. */
export function takingsExplain(id: string, subject: string, cash: Fils,
  card: Fils, say: Say): Explanation {
  return { id: `pos-day:${id}`, title: say("ex.dayTitle"), subject,
    summary: say("ex.daySummary"), result: { label: say("ov.sales"),
      value: m(cash + card) },
    inputs: [{ label: say("pay.cash"), value: m(cash),
      from: say("ex.fromReceipts") }, { label: say("pay.card"),
      value: m(card), from: say("ex.fromReceipts") }],
    rules: [], steps: [{ text: say("pay.cash"), value: m(cash),
      op: "add" }, { text: say("pay.card"), value: m(card), op: "add" },
    { text: say("ov.sales"), value: m(cash + card), op: "total" }],
    notComputed: [say("ex.voidsNot")], scope: say("ex.scope") };
}
