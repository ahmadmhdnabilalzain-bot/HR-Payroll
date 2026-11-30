import type { Cell } from "../lib/csv";
import type { PdfDoc, PdfSection } from "../pdf/types";
import { reportPdf } from "../pdf/report";
import { AGE_COL, oldestText } from "./ageing-explain";
import type { Seat } from "../payables/access";
import {
  AGE_BUCKETS, ageingOf, seesAgeing, type Ageing, type AgeRow,
  type AgeSort,
} from "./ageing-rows";
import type { Column } from "./commit-table";
import { onTimeText, varianceText } from "./perf-explain";
import type { PerfRow } from "./perf-rows";
import { money, type RepCtx } from "./report-ctx";

/** The supplier performance table as cells: screen, PDF and download. */
export function perfColumns(c: RepCtx): Column[] {
  return [
    { label: c.say("rep.col.supplier") },
    { label: c.say("rep.col.orders"), end: true },
    { label: c.say("rep.col.onTime") },
    { label: c.say("rep.col.variancePct"), end: true },
    { label: c.say("rep.col.varianceAmt"), end: true, money: true },
    { label: c.say("rep.col.spend"), end: true, money: true },
    { label: c.say("rep.col.openOrders"), end: true },
  ];
}

export const perfCells = (c: RepCtx, r: PerfRow): Cell[] => [
  r.name, r.orders.length, onTimeText(c, r), varianceText(c, r),
  { fils: money(r.perf.priceVarianceFils), signed: true },
  { fils: money(r.spend) }, r.open.length];

/** Supplier ageing as cells: the screen, the PDF and the download. */
export function ageColumns(c: RepCtx): Column[] {
  return [{ label: c.say("age.col.supplier") },
    ...AGE_BUCKETS.map((b) => ({ label: c.say(AGE_COL[b]), end: true,
      money: true })),
    { label: c.say("age.col.total"), end: true, money: true },
    { label: c.say("age.col.oldest"), end: true }];
}

export const ageCells = (c: RepCtx, r: AgeRow): Cell[] => [r.name,
  ...AGE_BUCKETS.map((b) => ({ fils: money(r.by[b]) })),
  { fils: money(r.total) }, oldestText(c, r)];

/** The note under the ageing table: bills not yet owed, if any. */
export const waitingText = (c: RepCtx, a: Ageing): string | null =>
  a.waiting.length === 0 ? null : a.waiting.length === 1
    ? c.say("age.waitingOne") : c.say("age.waiting", { n: a.waiting.length });

/** What the PDF holds of supplier ageing: undefined (left out) for a
 * seat Payables refuses, "error" when it could not be worked out (as
 * the screen says), null when Payables is off. */
export type AgePart = Ageing | null | "error" | undefined;

/** Supplier ageing for the PDF, with the screen's protection. */
export function ageingPart(c: RepCtx, seat: Seat, sort: AgeSort): AgePart {
  if (!seesAgeing(seat)) return undefined;
  try {
    return ageingOf(c, sort);
  } catch {
    return "error";
  }
}

/** The ageing section of the PDF (null: Payables is off). */
export function ageSection(c: RepCtx, a: Ageing | null | "error")
  : PdfSection {
  const heading = c.say("age.title");
  if (a === "error") return { heading, paragraphs: [c.say("rep.error")] };
  if (a === null) return { heading, paragraphs: [c.say("age.off")] };
  const note = c.say("age.note", { date: c.day(c.today) });
  const wait = waitingText(c, a);
  const paragraphs = [note, ...(a.rows.length === 0
    ? [c.say("age.empty")] : []), ...(wait === null ? [] : [wait])];
  if (a.rows.length === 0) return { heading, paragraphs };
  const cols = ageColumns(c);
  return { heading, paragraphs, table: {
    columns: cols.map((x) => x.label),
    rows: a.rows.map((r) => ageCells(c, r)), total: ageCells(c, a.totals),
    align: cols.map((x) => x.end === true ? "end" : "start"),
    money: cols.flatMap((x, j) => x.money === true ? [j] : []) } };
}

/** The page's PDF: performance, then (when given) supplier ageing;
 * undefined leaves the ageing out (a seat Payables refuses). */
export function perfDoc(c: RepCtx, rows: readonly PerfRow[],
  age?: AgePart): PdfDoc {
  return reportPdf({ title: c.say("rep.perf.title"),
    period: c.say("rep.asOf", { date: c.day(c.today) }),
    columns: perfColumns(c), rows: rows.map((r) => perfCells(c, r)),
    note: c.say("rep.perf.note"),
    extra: { generatedOn: c.today, landscape: true,
      ...(c.lang === "ar" ? { lang: "ar" as const } : {}),
      ...(age === undefined ? {} : { sections: [ageSection(c, age)] }) } });
}
