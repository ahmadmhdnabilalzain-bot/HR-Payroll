import { fils } from "@payroll/engine";
import { count, money, text, type Explanation, type ExplainRule }
  from "../components/explain";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { hoursText, workedMinutes, type InvoiceWorking } from "./hours";
import type { Sheet } from "./state";
import type { Tx } from "./strings";

/** Explanations for every figure the module shows. Text arrives in the
 * reader's language; money stays in fils so Hide amounts masks it. */
const F = (n: number) => fils(BigInt(n));

function rule(tx: Tx, key: Parameters<Tx>[0]): ExplainRule {
  return { text: tx(key), status: "unsourced",
    statusLabel: tx("explOwn"), citation: null };
}

/** The temps on one day: one step per site, then the total. */
export function dayCountExplain(tx: Tx, lang: Lang, date: string,
  rows: readonly { site: string; n: number }[]): Explanation {
  const n = rows.reduce((t, r) => t + r.n, 0);
  const words = (k: number): string => tx("tempsN", { n: k });
  return { id: `temp-day:${date}`, title: tx("explDayTitle"),
    subject: formatDate(date, lang), summary: tx("explDaySummary",
      { n: words(n) }),
    result: { label: tx("explDayTitle"), value: count(n, words(n)) },
    inputs: rows.map((r) => ({ label: r.site, value: count(r.n,
      words(r.n)), from: tx("explFromSchedule") })),
    rules: [rule(tx, "explDayRule")],
    steps: [...rows.map((r) => ({ text: r.site, op: "add" as const,
      value: count(r.n, words(r.n)) })), { text: tx("explTotal"),
      op: "total" as const, value: count(n, words(n)) }],
    notComputed: [], scope: tx("explScope") };
}

/** The hours of one sheet: each day's span less the break. */
export function sheetExplain(tx: Tx, lang: Lang, sh: Sheet):
  Explanation {
  const h = (m: number): string => tx("hoursN", { h: hoursText(m) });
  return { id: `temp-sheet:${sh.id}`, title: tx("explSheetTitle"),
    subject: sh.ref, summary: tx("explSheetSummary", { h: h(sh.minutes) }),
    result: { label: tx("explSheetTitle"),
      value: count(sh.minutes, h(sh.minutes)) },
    inputs: [{ label: tx("week"), value: text(formatDate(sh.weekStart,
      lang)), from: tx("explFromManager") }],
    rules: [rule(tx, "explSheetRule")],
    steps: [...sh.days.map((d) => {
      const m = workedMinutes(d) ?? 0;
      return { text: `${formatDate(d.date, lang)}, ${d.start} - ${d.end}` +
        `, ${tx("breakN", { n: d.breakMin })}`, op: "add" as const,
      value: count(m, h(m)) };
    }), { text: tx("explTotal"), op: "total" as const,
      value: count(sh.minutes, h(sh.minutes)) }],
    notComputed: [], scope: tx("explScope") };
}

/** Hours signed off times the agreed rate, line by line. */
export function expectedExplain(tx: Tx, lang: Lang, w: InvoiceWorking,
  who: (workerId: string) => string, id: string): Explanation {
  const h = (m: number): string => tx("hoursN", { h: hoursText(m) });
  return { id: `temp-expected:${id}`, title: tx("explExpectedTitle"),
    subject: id, summary: tx("explExpectedSummary"),
    result: { label: tx("expected"), value: money(F(w.expected)) },
    inputs: w.lines.map((l) => ({ label: `${l.ref} · ${who(l.workerId)}`,
      value: count(l.minutes, h(l.minutes)),
      from: formatDate(l.weekStart, lang) })),
    rules: [rule(tx, "explExpectedRule")],
    steps: [...w.lines.map((l) => ({ text: `${l.ref} · ${h(l.minutes)}`,
      op: "add" as const, value: money(F(l.fils)) })),
    { text: tx("explTotal"), op: "total" as const,
      value: money(F(w.expected)) }],
    notComputed: [tx("explNotComputed")], scope: tx("explScope") };
}

/** The agency's total less what the signed hours come to. */
export function diffExplain(tx: Tx, w: InvoiceWorking, id: string):
  Explanation | undefined {
  if (w.invoice === null || w.diff === null) return undefined;
  return { id: `temp-diff:${id}`, title: tx("explDiffTitle"), subject: id,
    summary: tx("explDiffSummary"),
    result: { label: tx("difference"), value: money(F(w.diff)) },
    inputs: [{ label: tx("invoiceTotal"), value: money(F(w.invoice)),
      from: tx("explFromAgency") },
    { label: tx("expected"), value: money(F(w.expected)),
      from: tx("explFromSheets") }],
    rules: [rule(tx, "explDiffRule")],
    steps: [{ text: tx("invoiceTotal"), op: "add", value:
      money(F(w.invoice)) }, { text: tx("expected"), op: "less",
      value: money(F(w.expected)) }, { text: tx("difference"),
      op: "total", value: money(F(w.diff)) }],
    notComputed: [], scope: tx("explScope") };
}
