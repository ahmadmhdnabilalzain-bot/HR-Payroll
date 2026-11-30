import type { Cell } from "../lib/csv";
import type { PdfDoc } from "../pdf/types";
import { reportPdf } from "../pdf/report";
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

export function perfDoc(c: RepCtx, rows: readonly PerfRow[]): PdfDoc {
  return reportPdf({ title: c.say("rep.perf.title"),
    period: c.say("rep.asOf", { date: c.day(c.today) }),
    columns: perfColumns(c), rows: rows.map((r) => perfCells(c, r)),
    note: c.say("rep.perf.note"),
    extra: { generatedOn: c.today, landscape: true,
      ...(c.lang === "ar" ? { lang: "ar" as const } : {}) } });
}
