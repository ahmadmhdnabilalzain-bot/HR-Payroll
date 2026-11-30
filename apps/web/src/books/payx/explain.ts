import { fils, payxFormatRate, payxExchange } from "@payroll/engine";
import { count, money, text, type Explanation }
  from "../../components/explain/types";
import { foreignText } from "./fmt";
import type { CreditView, FxBillView } from "./model";
import type { Say } from "./words";

const f = fils;

/** The conversion, line by line: foreign x rate = AED, rounded half up,
 * the tie-out in the largest line, then the VAT of the document. */
export function conversionExplain(b: FxBillView, say: Say): Explanation {
  const rate = payxFormatRate(b.rate);
  const lines = b.conv.lines;
  const tie = b.conv.difference;
  return { id: `books-payx:fx:${b.id}`,
    title: say("ex.conv.title", { number: b.number }),
    subject: b.supplierName,
    summary: say("ex.conv.summary", { cur: b.currency, rate }),
    result: { label: say("ex.conv.result"), value: money(f(b.gross)) },
    inputs: [
      { label: say("ex.rate"), value: text(`${rate} AED / ${b.currency}`),
        from: say("ex.rate.from", { source: b.rateSource,
          date: b.rateDate }) },
      { label: say("ex.foreign"),
        value: text(foreignText(b.conv.foreignTotal, b.currency)),
        from: say("ex.foreign.from", { number: b.number }) }],
    rules: [
      { text: say("ex.round"), status: "convention", statusLabel: null,
        citation: say("ex.round.src") },
      { text: say("ex.rate.own"), status: "unsourced", statusLabel: null,
        citation: null }],
    steps: [
      ...lines.map((l, i) => ({ text: say("ex.line", { n: i + 1,
        foreign: foreignText(l.foreign, b.currency), rate }),
      value: money(f(l.rounded)), op: "add" as const })),
      ...(tie === 0n ? [] : [{ text: say("ex.tie"),
        value: money(f(tie < 0n ? -tie : tie)),
        op: (tie < 0n ? "less" : "add") as "less" | "add" }]),
      { text: say("ex.net"), value: money(f(b.conv.aedTotal)),
        op: "total" as const },
      { text: say("ex.net.again"), value: money(f(b.conv.aedTotal)),
        op: "add" as const },
      { text: say("ex.vat"), value: money(f(b.vat)), op: "add" as const },
      { text: say("ex.gross"), value: money(f(b.gross)),
        op: "total" as const }],
    notComputed: [say("ex.notcomputed.vat")],
    scope: say("ex.scope") };
}

/** What is owed on a foreign bill: gross, less notes, less payments. */
export function fxOwedExplain(b: FxBillView, say: Say): Explanation {
  const steps = b.run.steps.filter((s) => !s.over);
  return { id: `books-payx:fx-owed:${b.id}`,
    title: say("ex.owed.title", { number: b.number }),
    subject: b.supplierName, summary: say("ex.owed.summary"),
    result: { label: say("ex.owed.result"), value: money(f(b.owedAed)) },
    inputs: [{ label: say("ex.owed.in"), value: money(f(b.gross)),
      from: say("ex.owed.from") }],
    rules: [{ text: say("ex.owed.rule"), status: "convention",
      statusLabel: null, citation: say("ex.round.src") }],
    steps: [{ text: say("ex.gross"), value: money(f(b.gross)),
      op: "add" as const },
    ...steps.map((s) => ({ text: say(s.kind === "credit" ? "ex.owed.credit"
      : "ex.owed.pay", { foreign: foreignText(s.foreign, b.currency) }),
    value: money(f(s.bookedAed + s.vat)), op: "less" as const })),
    { text: say("ex.owed.result"), value: money(f(b.owedAed)),
      op: "total" as const }],
    notComputed: [say("ex.owed.not")], scope: say("ex.scope") };
}

/** What is owed on a payables bill: gross, less notes, less payments. */
export function apOwedExplain(p: { id: string; number: string;
  supplier: string; gross: bigint; credits: bigint; paid: bigint;
  owed: bigint }, say: Say): Explanation {
  return { id: `books-payx:ap-owed:${p.id}`,
    title: say("ex.owed.title", { number: p.number }), subject: p.supplier,
    summary: say("ex.owed.summary"),
    result: { label: say("ex.owed.result"), value: money(f(p.owed)) },
    inputs: [{ label: say("ex.owed.in"), value: money(f(p.gross)),
      from: say("ex.owed.fromAp") }],
    rules: [{ text: say("ex.owed.rule"), status: "convention",
      statusLabel: null, citation: say("ex.round.src") }],
    steps: [{ text: say("ex.gross"), value: money(f(p.gross)),
      op: "add" as const },
    { text: say("ex.owed.credits"), value: money(f(p.credits)),
      op: "less" as const },
    { text: say("ex.owed.paid"), value: money(f(p.paid)),
      op: "less" as const },
    { text: say("ex.owed.result"), value: money(f(p.owed)),
      op: "total" as const }],
    notComputed: [say("ex.owed.not")], scope: say("ex.scope") };
}

/** A credit note: the VAT reversed pro rata and the net taken back. */
export function creditExplain(c: CreditView, say: Say): Explanation {
  const gross = c.aed;
  const vat = c.vat;
  return { id: `books-payx:credit:${c.id}`,
    title: say("ex.credit.title", { number: c.number }),
    subject: c.supplierName, summary: say("ex.credit.summary"),
    result: { label: say("ex.credit.result"), value: money(f(gross - vat)) },
    inputs: [{ label: say("ex.credit.in"),
      value: count(1, c.billNumber), from: say("ex.credit.from") }],
    rules: [{ text: say("ex.credit.rule"), status: "convention",
      statusLabel: null, citation: say("ex.round.src") }],
    steps: [{ text: say("ex.credit.gross"), value: money(f(gross)),
      op: "add" as const },
    { text: say("ex.credit.vat"), value: money(f(vat)),
      op: "less" as const },
    { text: say("ex.credit.result"), value: money(f(gross - vat)),
      op: "total" as const }],
    notComputed: [], scope: say("ex.scope") };
}

/** One payment's exchange difference: paid less booked. */
export function differenceExplain(b: FxBillView, payId: string, say: Say)
  : Explanation | undefined {
  const p = b.pays.find((x) => x.id === payId);
  const st = p?.step;
  if (p === undefined || st === null || st === undefined) return undefined;
  const d = st.difference;
  const kind = payxExchange(d);
  return { id: `books-payx:fx-diff:${p.id}`,
    title: say("ex.diff.title", { number: b.number }),
    subject: b.supplierName,
    summary: say(`ex.diff.${kind}`),
    result: { label: say(`ex.diff.label.${kind}`), value: money(f(d)) },
    inputs: [{ label: say("ex.rate"), value: text(payxFormatRate(p.rate)),
      from: say("ex.rate.from", { source: p.rateSource,
        date: p.rateDate }) }],
    rules: [{ text: say("ex.diff.rule"), status: "convention",
      statusLabel: null, citation: say("ex.round.src") }],
    steps: [{ text: say("ex.diff.paid", { foreign:
      foreignText(p.foreign, b.currency) }), value: money(f(st.payAed)),
    op: "add" as const },
    { text: say("ex.diff.booked"), value: money(f(st.bookedAed)),
      op: "less" as const },
    { text: say(`ex.diff.label.${kind}`), value: money(f(d)),
      op: "total" as const }],
    notComputed: [say("ex.diff.account")], scope: say("ex.scope") };
}
