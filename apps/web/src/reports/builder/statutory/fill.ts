import { AS_OF } from "../clock";
import type { Fils } from "@payroll/engine";
import type { Cell } from "../../../lib/csv";
import type { PdfDoc, PdfSection } from "../../../pdf/types";
import type { DemoState } from "../../../demo/state";
import { runReport, viewerOf } from "../engine";
import { datasetById } from "../datasets";
import type { DatasetCtx, OutCell, ReportDef, RunResult, Viewer, Words }
  from "../types";
import { fillWords, WS } from "../words-statutory";
import { addDays, monthBounds } from "./dates";
import { FIXED_NOTE, type StatutoryTemplate } from "./templates";

type Lang = "en" | "ar";

/** A signature line left blank on purpose. */
const BLANK = "____________________";

/** The chosen period: a month ("2026-10") or none. */
export interface PeriodSel { month: string | null }

/** Who is looking, from the store (the masking rule starts here). */
export const viewerFrom = (s: Pick<DemoState, "role" | "seatGrants" |
  "hideAmounts">): Viewer => viewerOf(s);

/** The dates the period covers, or null for all dates. */
export function periodRange(t: StatutoryTemplate, sel: PeriodSel)
  : { from: string; to: string } | null {
  const p = t.period;
  if (p === undefined) return null;
  if (p.mode === "ahead") return { from: AS_OF,
    to: addDays(AS_OF, p.days ?? 90) };
  return sel.month === null ? null : monthBounds(sel.month);
}

/** The template's report with its period applied. */
export function defOf(t: StatutoryTemplate, sel: PeriodSel): ReportDef {
  const r = periodRange(t, sel);
  if (r === null || t.period === undefined) return t.def;
  return { ...t.def, filters: [...t.def.filters, { col: t.period.col,
    op: "between", value: r.from, to: r.to }] };
}

/**
 * Pure: template + records + viewer to rows. The report engine applies
 * the seat and masking rules (pay columns are dropped for any seat but
 * HR and the General manager, and masked while amounts are hidden), so
 * nothing is re-checked, and nothing is read around it, here.
 */
export function fillTemplate(t: StatutoryTemplate, ctx: DatasetCtx,
  viewer: Viewer, sel: PeriodSel = { month: null }): RunResult {
  const ds = datasetById(t.dataset);
  if (ds === undefined) {
    return { columns: [], rows: [], totals: null, refused: [],
      notes: [{ en: "The data this layout needs is not available.",
        ar: WS.noDataset.ar }], rowCount: 0 };
  }
  return runReport(defOf(t, sel), ds, ctx, viewer);
}

const cellOf = (c: OutCell): Cell =>
  typeof c === "object" ? { fils: c.fils as Fils } : c;

/** The period as a line of text. */
export function periodText(t: StatutoryTemplate, sel: PeriodSel,
  lang: Lang): string {
  const r = periodRange(t, sel);
  if (r === null) return fillWords(WS.asAt, lang, { date: AS_OF });
  return fillWords(WS.next90, lang, { from: r.from, to: r.to });
}

/** The PDF of a filled layout: title block, period line, columns, the
 * fixed note and two blank signature blocks. */
export function layoutDoc(t: StatutoryTemplate, res: RunResult,
  lang: Lang, sel: PeriodSel): PdfDoc {
  const w = (x: Words): string => x[lang];
  const money = res.columns.flatMap((c, i) =>
    c.kind === "money" ? [i] : []);
  const table = { columns: res.columns.map((c) => w(c.label)),
    rows: res.rows.map((r) => r.map(cellOf)),
    align: res.columns.map((c) => c.kind === "text" || c.kind === "date"
      || c.kind === "enum" ? "start" as const : "end" as const),
    ...(res.totals === null ? {} : { total: res.totals.map(cellOf) }),
    ...(money.length === 0 ? {} : { money }) };
  const note: string[] = [...res.notes.map(w), w(FIXED_NOTE)];
  const sign: PdfSection = { kvs: [
    [w(WS.preparedBy), BLANK], [w(WS.reviewedBy), BLANK]] };
  return { kind: "report", title: w(t.layout.title), lang,
    subtitle: fillWords(WS.periodLine, lang,
      { period: periodText(t, sel, lang) }),
    meta: [[w(WS.preview), fillWords(WS.rows, lang,
      { n: res.rowCount })]],
    sections: [{ table }, { paragraphs: note }, sign],
    ...(t.layout.landscape === true ? { landscape: true } : {}) };
}
