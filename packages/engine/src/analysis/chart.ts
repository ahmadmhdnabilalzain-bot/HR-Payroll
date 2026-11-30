import type {
  Aggregate, Cell, ReportDefinition, ReportResult, ResultColumn,
} from "./types";
import { filsOf, isEmpty, numberOf, round2 } from "./values";

/* Tuning limits for readability, not rules. */
export const MAX_CATEGORIES = 40;
export const MAX_STACKS = 6;
export const MAX_SERIES = 3;
/** The key of the x value in every data point. */
export const X = "__x";

export type PointValue = string | number | bigint | null;

export interface ChartSeries {
  key: string;
  /** Column label or the second-level value; null: an empty value. */
  label: string | null;
  stacked: boolean;
  /** The folded-together series of small second-level values. */
  other?: boolean;
  type: "money" | "number";
  agg?: Aggregate;
}

/**
 * Chart data: categories on the x axis (null is an empty group, the
 * screen words it) and one series per measure (one grouping level) or
 * one stacked series per second-level value (two levels). Money stays
 * bigint fils; the drawing layer converts at the last step.
 */
export interface ChartSpec {
  data: Record<string, PointValue>[];
  xKey: string;
  series: ChartSeries[];
  /** True when categories were dropped to keep the chart readable. */
  clipped: boolean;
}

const EMPTY: ChartSpec = { xKey: X, data: [], series: [], clipped: false };
const category = (v: Cell | undefined): string | null =>
  isEmpty(v ?? null) ? null : String(v);
const valueOf = (c: ResultColumn, v: Cell | undefined): bigint | number =>
  c.type === "money" ? filsOf(v) ?? 0n : numberOf(v) ?? 0;
const isMeasure = (c: ResultColumn): boolean =>
  c.type === "money" || c.type === "number";

function singleLevel(r: ReportResult, groupKey: string): ChartSpec {
  const numeric = r.columns.filter((c) => c.key !== groupKey && isMeasure(c));
  const series = numeric.filter((c) => c.type === numeric[0]?.type)
    .slice(0, MAX_SERIES);
  const rows = r.rows.slice(0, MAX_CATEGORIES);
  return {
    xKey: X,
    data: rows.map((row) => Object.fromEntries([
      [X, category(row[groupKey])],
      ...series.map((s): [string, PointValue] =>
        [s.key, valueOf(s, row[s.key])]),
    ])),
    series: series.map((s) => ({ key: s.key, label: s.label, stacked: false,
      type: s.type === "money" ? "money" : "number",
      ...(s.agg === undefined ? {} : { agg: s.agg }) })),
    clipped: r.rows.length > rows.length,
  };
}

const add = (a: PointValue | undefined, b: bigint | number, money: boolean)
  : bigint | number => money
  ? (typeof a === "bigint" ? a : 0n) + (b as bigint)
  : round2((typeof a === "number" ? a : 0) + (b as number));

function twoLevel(r: ReportResult, outer: string, inner: string): ChartSpec {
  const m = r.columns.find((c) => c.key !== outer && c.key !== inner &&
    isMeasure(c));
  if (m === undefined) return EMPTY;
  const money = m.type === "money";
  const weight = new Map<string | null, number>();
  for (const row of r.rows) {
    const k = category(row[inner]);
    const w = Math.abs(Number(valueOf(m, row[m.key])));
    weight.set(k, (weight.get(k) ?? 0) + w);
  }
  const ranked = [...weight.entries()].sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
  const top = ranked.slice(0, MAX_STACKS);
  const stackKey = (v: string | null): string =>
    top.includes(v) ? `s${top.indexOf(v)}` : "other";
  const cats: (string | null)[] = [];
  const by = new Map<string | null, Record<string, PointValue>>();
  for (const row of r.rows) {
    const x = category(row[outer]);
    if (!by.has(x)) { cats.push(x); by.set(x, { [X]: x }); }
    const point = by.get(x)!;
    const key = stackKey(category(row[inner]));
    point[key] = add(point[key], valueOf(m, row[m.key]), money);
  }
  const type = money ? "money" : "number";
  const series: ChartSeries[] = top.map((name, i) =>
    ({ key: `s${i}`, label: name, stacked: true, type }));
  if (ranked.length > MAX_STACKS) {
    series.push({ key: "other", label: null, stacked: true, other: true,
      type });
  }
  const kept = cats.slice(0, MAX_CATEGORIES);
  const data = kept.map((x) => {
    const point = by.get(x)!;
    for (const s of series) {
      if (!(s.key in point)) point[s.key] = money ? 0n : 0;
    }
    return point;
  });
  return { xKey: X, data, series, clipped: cats.length > kept.length };
}

/** An ungrouped list: the first text or date column against the amounts. */
function detail(r: ReportResult): ChartSpec {
  const c = r.columns.find((x) =>
    x.type === "text" || x.type === "date" || x.type === "enum");
  return c === undefined ? EMPTY : singleLevel(r, c.key);
}

export function buildChart(r: ReportResult, def: ReportDefinition)
  : ChartSpec {
  const [a, b] = def.groupBy;
  if (a !== undefined && b !== undefined) {
    return twoLevel(r, a.column, b.column);
  }
  return a === undefined ? detail(r) : singleLevel(r, a.column);
}
