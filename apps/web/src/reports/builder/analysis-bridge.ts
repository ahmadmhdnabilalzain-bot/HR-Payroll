import {
  buildChart, pivotResult, runDefinition, validateDefinition,
  type Cell, type ChartSpec, type ColumnMeta, type DatasetMeta,
  type Measure, type PivotTable, type ReportDefinition, type ReportResult,
  type Row,
} from "@payroll/engine/analysis";
import { fils } from "@payroll/engine";
import { amountsHidden } from "../../ui/mask";
import { matches, mayUse, runReport, visibleColumns } from "./engine";
import type {
  Agg, BuilderColumn, BuilderDataset, DataRow, DatasetCtx, OutCell,
  ReportDef, ResultColumn, RunResult, Viewer, Words,
} from "./types";

/**
 * Adapter between the report builder and the analysis engine
 * (@payroll/engine/analysis). The builder keeps its own flow, filters
 * and masking. This file adds only what the builder lacks: a second
 * grouping level, a pivot and a chart spec. A definition without the
 * new optional fields (groupBy2, chart, pivot) goes straight to the
 * builder's own runReport: the output is the same object, so every saved
 * view runs exactly as before.
 *
 * Masking is kept here: pay columns the seat may not read are never
 * sent to the engine, and an amount that is hidden is not a measure, a
 * group or a chart series. Money is bigint fils all the way through.
 */

export interface AnalysisRun extends RunResult {
  /** Chart data when the definition asked for a chart. */
  chart?: ChartSpec;
  /** Cross-tab when the definition asked for a pivot (two levels). */
  pivot?: PivotTable;
}

const w = (en: string, ar: string): Words => ({ en, ar });

const NOTE_AMOUNTS_HIDDEN = w(
  "Amounts stay hidden, so amount columns are left out of this view.",
  "تبقى المبالغ مخفية، لذا حُذفت أعمدة المبالغ من هذا العرض.");
const NOTE_GROUP2 = w(
  "The second grouping was ignored: choose a name, status or date column.",
  "لم يُطبَّق التجميع الثاني: اختر عمود اسم أو حالة أو تاريخ.");
const NOTE_PIVOT = w(
  "A pivot needs two grouping columns.",
  "يحتاج الجدول المحوري إلى عمودي تجميع.");

/** No relative date is used here, so the engine never reads this. */
const NO_CLOCK = "1970-01-01";

const isAmount = (c: BuilderColumn): boolean =>
  c.kind === "money" || c.pay === true;

/** The builder's column in the engine's terms (enum is read as text). */
export function toColumnMeta(c: BuilderColumn): ColumnMeta {
  const type = c.kind === "enum" ? "text" : c.kind;
  return { key: c.id, label: c.label.en, type };
}

export function toDatasetMeta(ds: BuilderDataset,
  cols: readonly BuilderColumn[]): DatasetMeta {
  return { key: ds.id, label: ds.label.en, columns: cols.map(toColumnMeta) };
}

/** A builder row as an engine row, only the columns sent. Fils stay bigint. */
export function toEngineRow(r: DataRow, cols: readonly BuilderColumn[]): Row {
  return Object.fromEntries(cols.map((c): [string, Cell] => {
    const v = r[c.id] ?? null;
    if (c.kind === "money") {
      return [c.id, typeof v === "number" ? BigInt(Math.round(v)) : v];
    }
    return [c.id, v];
  }));
}

const defaultAgg = (c: BuilderColumn): Agg =>
  c.kind === "number" || c.kind === "money" ? "sum" : "count";

/** The aggregate the builder would use, kept to what the engine allows. */
function measureOf(c: BuilderColumn, def: ReportDef): Measure {
  const chosen = def.aggs[c.id] ?? defaultAgg(c);
  const numeric = c.kind === "number" || c.kind === "money";
  return { column: c.id, agg: numeric ? chosen : "count" };
}

/** Cells for the screen: fils as { fils }, a null as empty text. */
function outCell(cell: Cell | undefined, money: boolean): OutCell {
  if (cell === null || cell === undefined) return "";
  if (money && typeof cell === "bigint") return { fils: fils(cell) };
  if (typeof cell === "bigint") return Number(cell);
  return cell;
}

function chartOf(res: ReportResult, def: ReportDefinition): ChartSpec {
  return buildChart(res, def);
}

/** The builder's table as an engine result, masked columns left out. */
function engineResultOf(r: RunResult): ReportResult {
  const keep = r.columns.map((c, i) => ({ c, i })).filter((x) => !x.c.masked);
  return {
    columns: keep.map(({ c }) => ({ key: c.id, label: c.label.en,
      type: c.kind === "enum" ? "text" : c.kind })),
    rows: r.rows.map((row) => Object.fromEntries(keep.map(({ c, i }) => {
      const cell = row[i] ?? "";
      const v: Cell = typeof cell === "object" ? cell.fils
        : cell === "" ? null : cell;
      return [c.id, v];
    }))),
    totals: {}, matched: r.rowCount, truncated: false, grouped: true,
  };
}

/** One grouping level plus a chart: the builder's table is kept. */
function withChart(def: ReportDef, base: RunResult): AnalysisRun {
  if (def.groupBy === null || base.columns[0]?.id !== def.groupBy) {
    return base; // the grouping was ignored (masked): nothing to chart
  }
  const res = engineResultOf(base);
  const spec = chartOf(res, { dataset: "", columns: [], filters: [],
    groupBy: [{ column: def.groupBy }], measures: [], chart: "bar" });
  return { ...base, chart: spec };
}

interface Levels {
  g1: BuilderColumn;
  g2: BuilderColumn;
  measures: BuilderColumn[];
  notes: Words[];
}

/** Picks the two group columns and the measure columns, or null. */
function levelsOf(def: ReportDef, ds: BuilderDataset, v: Viewer)
  : Levels | null {
  const readable = visibleColumns(ds, v);
  const hide = amountsHidden(v);
  const find = (id: string | null | undefined): BuilderColumn | undefined =>
    readable.find((c) => c.id === id);
  const g1 = find(def.groupBy);
  const g2 = find(def.groupBy2);
  const usable = (c: BuilderColumn | undefined): c is BuilderColumn =>
    c !== undefined && !isAmount(c) && c.kind !== "number";
  if (!usable(g1) || !usable(g2) || g1.id === g2.id) return null;
  const notes: Words[] = [];
  const picked = def.columns.map((id) => find(id))
    .filter((c): c is BuilderColumn => c !== undefined &&
      c.id !== g1.id && c.id !== g2.id);
  const measures = picked.filter((c) => !(hide && isAmount(c)));
  if (measures.length < picked.length) notes.push(NOTE_AMOUNTS_HIDDEN);
  return { g1, g2, measures, notes };
}

function engineDef(def: ReportDef, ds: BuilderDataset, l: Levels)
  : ReportDefinition {
  const group = (c: BuilderColumn) => c.kind === "date"
    ? { column: c.id, bucket: "month" as const } : { column: c.id };
  return validateDefinition(toDatasetMeta(ds, [l.g1, l.g2, ...l.measures]), {
    dataset: ds.id, columns: [], filters: [],
    groupBy: [group(l.g1), group(l.g2)],
    measures: l.measures.map((c) => measureOf(c, def)),
    sort: def.sort === null ? undefined : sortKey(def, l),
    chart: def.chart === true ? "bar" : "none",
  });
}

/** A sort only on a column the table shows (by its measure key). */
function sortKey(def: ReportDef, l: Levels): ReportDefinition["sort"] {
  const s = def.sort;
  if (s === null) return undefined;
  if (s.col === l.g1.id || s.col === l.g2.id) {
    return { key: s.col, dir: s.dir };
  }
  const c = l.measures.find((m) => m.id === s.col);
  if (c === undefined) return undefined;
  const m = measureOf(c, def);
  return { key: `${m.agg}:${m.column}`, dir: s.dir };
}

/** Rows after the builder's own filters (same rule, same masking). */
function filteredRows(def: ReportDef, ds: BuilderDataset, ctx: DatasetCtx,
  v: Viewer, cols: readonly BuilderColumn[]): readonly DataRow[] {
  const hide = amountsHidden(v);
  let rows = ds.rows(ctx);
  for (const f of def.filters) {
    const c = cols.find((x) => x.id === f.col);
    if (c === undefined || (hide && isAmount(c))) continue;
    rows = rows.filter((r) => matches(c, f, r[c.id] ?? null));
  }
  return rows;
}

function twoLevel(def: ReportDef, ds: BuilderDataset, ctx: DatasetCtx,
  v: Viewer, base: RunResult, l: Levels): AnalysisRun {
  const cols = visibleColumns(ds, v);
  const used = [l.g1, l.g2, ...l.measures];
  const ed = engineDef(def, ds, l);
  const rows = filteredRows(def, ds, ctx, v, cols)
    .map((r) => toEngineRow(r, cols));
  const res = runDefinition(toDatasetMeta(ds, cols), ed, rows, NO_CLOCK);
  const keys = res.columns.map((c) => c.key);
  const out = res.columns.map((rc): ResultColumn => {
    const id = rc.agg === undefined ? rc.key
      : rc.key.slice(rc.key.indexOf(":") + 1);
    const c = used.find((x) => x.id === id);
    const kind = rc.agg === "count" || rc.bucket !== undefined
      ? (rc.bucket !== undefined ? "text" : "number") : (c?.kind ?? "text");
    return { id, label: c?.label ?? w(id, id), kind, masked: false };
  });
  const body = res.rows.map((r) => keys.map((k, i) =>
    outCell(r[k], out[i]?.kind === "money")));
  const totals = def.totals ? totalsRow(res, keys, out) : null;
  const run: AnalysisRun = { columns: out, rows: body, totals,
    refused: base.refused, notes: [...base.notes, ...l.notes],
    rowCount: body.length };
  if (def.chart === true) run.chart = chartOf(res, ed);
  if (def.pivot === true) {
    const p = pivotResult(res, ed);
    if (p !== null) run.pivot = p;
  }
  return run;
}

function totalsRow(res: ReportResult, keys: readonly string[],
  out: readonly ResultColumn[]): OutCell[] {
  const labelAt = out.findIndex((c) => c.kind !== "money" &&
    c.kind !== "number");
  return keys.map((k, i) => {
    if (i === labelAt) return "Total";
    const t = res.totals[k];
    return t === undefined ? "" : outCell(t, out[i]?.kind === "money");
  });
}

/**
 * Runs a definition for one viewer. With none of groupBy2, chart or pivot
 * set it is exactly runReport (same result object). Otherwise the
 * builder's masking notes are kept and the engine adds the new parts.
 */
export function runWithAnalysis(def: ReportDef, ds: BuilderDataset,
  ctx: DatasetCtx, v: Viewer): AnalysisRun {
  const wantsMore = (def.groupBy2 ?? null) !== null || def.chart === true ||
    def.pivot === true;
  const base = runReport(def, ds, ctx, v);
  if (!wantsMore || !mayUse(ds, v) || def.groupBy === null) return base;
  if ((def.groupBy2 ?? null) === null) {
    const notes = def.pivot === true ? [...base.notes, NOTE_PIVOT]
      : base.notes;
    const one = def.chart === true ? withChart(def, base) : base;
    return { ...one, notes };
  }
  const levels = levelsOf(def, ds, v);
  if (levels === null) {
    return { ...withChartMaybe(def, base),
      notes: [...base.notes, NOTE_GROUP2] };
  }
  return twoLevel(def, ds, ctx, v, base, levels);
}

function withChartMaybe(def: ReportDef, base: RunResult): AnalysisRun {
  return def.chart === true ? withChart(def, base) : base;
}
