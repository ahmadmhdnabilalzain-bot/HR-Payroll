import type { Cell } from "../lib/csv";
import type { PdfDoc, PdfSection } from "../pdf/types";
import { reportPdf } from "../pdf/report";
import {
  FIGURES, sumOf, type CommitRow, type Group, type GroupBy, type WaitingReq,
} from "./commit-rows";
import { money, type RepCtx } from "./report-ctx";
import type { WordKey } from "./words";

/**
 * The commitments table as cells: the screen (ReportPage), the PDF and
 * the data download are all made from these, so they always agree.
 */
export interface Column { label: string; end?: boolean; money?: boolean;
  nowrap?: boolean }

const m = (n: number): Cell => ({ fils: money(n) });

export const FIG_COL: Record<(typeof FIGURES)[number], WordKey> = {
  ordered: "rep.col.ordered", received: "rep.col.received",
  billed: "rep.col.billed", open: "rep.col.open",
  accrued: "rep.col.accrued",
};

/** The column a figure sits in (0 order, 1 supplier, 2 centre). */
export const FIG_AT = 3;

export function commitColumns(c: RepCtx): Column[] {
  return [
    { label: c.say("rep.col.order"), nowrap: true },
    { label: c.say("rep.col.supplier") },
    { label: c.say("rep.col.centre") },
    ...FIGURES.map((f) => ({ label: c.say(FIG_COL[f]), end: true,
      money: true })),
    { label: c.say("rep.col.due"), nowrap: true },
    { label: c.say("rep.col.late"), nowrap: true },
  ];
}

export const commitCells = (c: RepCtx, r: CommitRow): Cell[] => [
  r.order.number, r.supplier, r.centre, ...FIGURES.map((f) => m(r[f])),
  c.day(r.due),
  r.overdue ? c.say("rep.overdue") : c.say("rep.onTrack"),
];

export function commitTotal(c: RepCtx, rows: readonly CommitRow[])
  : Cell[] {
  const s = sumOf(rows);
  return [c.say("rep.total"), rows.length === 1
    ? c.say("rep.oneOrder") : c.say("rep.nOrders", { n: rows.length }),
    "", ...FIGURES.map((f) => m(s[f])), "",
    c.say("rep.nLate", { n: rows.filter((r) => r.overdue).length })];
}

export function groupSection(c: RepCtx, groups: readonly Group[],
  by: GroupBy): PdfSection {
  return {
    heading: c.say(by === "supplier" ? "rep.bySupplier" : "rep.byCentre"),
    table: {
      columns: [c.say(by === "supplier" ? "rep.col.supplier"
        : "rep.col.centre"), c.say("rep.col.count"),
      ...FIGURES.map((f) => c.say(FIG_COL[f]))],
      rows: groups.map((g) => [g.label, g.rows.length,
        ...FIGURES.map((f) => m(g[f]))]),
      align: ["start", "end", "end", "end", "end", "end", "end"],
      money: [2, 3, 4, 5, 6],
    },
  };
}

export function reqColumns(c: RepCtx): Column[] {
  return [{ label: c.say("rep.col.req") }, { label: c.say("rep.col.title") },
    { label: c.say("rep.col.centre") }, { label: c.say("rep.col.needed") },
    { label: c.say("rep.col.estimate"), end: true, money: true }];
}

export const reqCells = (c: RepCtx, w: WaitingReq): Cell[] => [
  w.req.number, w.req.title, w.centre, c.day(w.req.neededBy),
  m(w.estimate)];

export function reqSection(c: RepCtx, ws: readonly WaitingReq[])
  : PdfSection {
  return {
    heading: c.say("rep.noOrder"),
    ...(ws.length === 0 ? { paragraphs: [c.say("rep.noOrderNone")] } : {
      table: { columns: reqColumns(c).map((x) => x.label),
        rows: ws.map((w) => reqCells(c, w)),
        align: ["start", "start", "start", "start", "end"], money: [4] },
    }),
  };
}

/** The more the PDF holds after the table: group totals and the
 * requisitions signed off with no order yet. */
export const commitExtra = (c: RepCtx, groups: readonly Group[],
  by: GroupBy, ws: readonly WaitingReq[]): Partial<PdfDoc> => ({
  landscape: true, generatedOn: c.today,
  ...(c.lang === "ar" ? { lang: "ar" as const } : {}),
  sections: [groupSection(c, groups, by), reqSection(c, ws)],
});

/** The whole PDF, as ReportPage makes it from the same parts. */
export function commitDoc(c: RepCtx, rows: readonly CommitRow[],
  groups: readonly Group[], by: GroupBy, ws: readonly WaitingReq[])
  : PdfDoc {
  return reportPdf({ title: c.say("rep.commit.title"),
    period: c.say("rep.asOf", { date: c.day(c.today) }),
    figure: { label: c.say("rep.figure"),
      value: { fils: money(sumOf(rows).open), signed: false } },
    columns: commitColumns(c), rows: rows.map((r) => commitCells(c, r)),
    total: commitTotal(c, rows), note: c.say("rep.commit.note"),
    extra: commitExtra(c, groups, by, ws) });
}
