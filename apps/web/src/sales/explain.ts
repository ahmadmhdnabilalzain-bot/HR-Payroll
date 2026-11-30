import { fils } from "@payroll/engine";
import {
  money,
  text,
  type Explanation,
  type ExplainStep,
  type SourceStatus,
} from "../components/explain/types";
import type { AgedItem } from "./aging";
import type { DocLine, Fils } from "./model";
import { pct, rateSource, totalsOf } from "./vat";
import type { Say } from "./words";

/**
 * The working behind every Sales figure, for the explain drawer: the
 * VAT (the engine's rate on the date and the rule pack's own source),
 * a document's total, an aged receivables cell, a statement balance.
 * Text is in the reader's language; money stays in fils for <Money/>.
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

/** The VAT of a quote or an invoice, line by line. */
export function vatExplain(id: string, subject: string,
  lines: readonly DocLine[], date: string, say: Say): Explanation {
  const t = totalsOf(lines, date);
  const r = rateSource(date);
  const steps: ExplainStep[] = lines.map((l, k) => ({
    text: say("ex.vatLine", { n: k + 1, code: l.taxCode }),
    value: m(t.byLine[l.id] ?? 0), op: "add" }));
  steps.push({ text: say("ex.vatTotal"), value: m(t.vat), op: "total" });
  return { id: `sales-vat:${id}`, title: say("ex.vatTitle"), subject,
    summary: say("ex.vatSummary"), result: { label: say("doc.vat"),
      value: m(t.vat) },
    inputs: [{ label: say("doc.net"), value: m(t.net),
      from: say("ex.fromLines") }, { label: say("ex.rate"),
      value: text(r === null ? "-" : pct(r.bps)),
      from: r === null ? say("ex.fromPack") : r.note || say("ex.fromPack") }],
    rules: rateRule(date, say), steps,
    notComputed: [say("ex.notSent")], scope: say("ex.scope") };
}

/** Net plus VAT: the document's total. */
export function totalExplain(id: string, subject: string,
  lines: readonly DocLine[], date: string, say: Say): Explanation {
  const t = totalsOf(lines, date);
  return { id: `sales-total:${id}`, title: say("ex.totalTitle"), subject,
    summary: say("ex.totalSummary"), result: { label: say("doc.total"),
      value: m(t.total) }, inputs: [{ label: say("doc.net"),
      value: m(t.net), from: say("ex.fromLines") }],
    rules: rateRule(date, say), steps: [
      { text: say("doc.net"), value: m(t.net), op: "add" },
      { text: say("doc.vat"), value: m(t.vat), op: "add" },
      { text: say("doc.total"), value: m(t.total), op: "total" }],
    notComputed: [], scope: say("ex.scope") };
}

/** One cell of the aged receivables: the invoices that make it up. */
export function agedExplain(id: string, subject: string, label: string,
  items: readonly AgedItem[], asOf: string, say: Say): Explanation {
  const sum = items.reduce((a, x) => a + x.owed, 0);
  const steps: ExplainStep[] = items.map((x) => ({
    text: say("ex.agedLine", { no: x.invoice.number, due: x.invoice.dueDate,
      days: Math.max(0, x.daysPast) }), value: m(x.owed), op: "add" }));
  steps.push({ text: label, value: m(sum), op: "total" });
  return { id: `sales-aged:${id}`, title: say("ex.agedTitle"), subject,
    summary: say("ex.agedSummary", { day: asOf }), result: { label,
      value: m(sum) }, inputs: [{ label: say("ex.asOf"), value: text(asOf),
      from: say("ex.fromClock") }],
    rules: [{ text: say("ex.agedRule"), status: "convention",
      statusLabel: null, citation: say("ex.ownRule") }],
    steps: steps.length === 1 ? [{ text: say("ex.agedNone"), value: m(0),
      op: "add" }, steps[0]!] : steps,
    notComputed: [say("ex.agedNot")], scope: say("ex.scopeBooks") };
}

/** A customer's balance on the statement: charged less received. */
export function balanceExplain(id: string, subject: string,
  charged: Fils, received: Fils, asOf: string, say: Say): Explanation {
  return { id: `sales-bal:${id}`, title: say("ex.balTitle"), subject,
    summary: say("ex.balSummary", { day: asOf }), result: {
      label: say("st.balance"), value: m(charged - received) },
    inputs: [{ label: say("ex.asOf"), value: text(asOf),
      from: say("ex.fromClock") }], rules: [],
    steps: [{ text: say("st.charged"), value: m(charged), op: "add" },
      { text: say("st.received"), value: m(received), op: "less" },
      { text: say("st.balance"), value: m(charged - received),
        op: "total" }],
    notComputed: [], scope: say("ex.scopeBooks") };
}
