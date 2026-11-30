import type { ReportDefinition, ReportResult } from "./types";

/**
 * Turns a report result into chart data for TrendChart: categories on the x axis and one series
 * per total (one grouping level), or one stacked series per second-level value (two levels).
 * Pure, so the rules (top series, "Other", caps) are unit-tested.
 */
export type ChartSpec = {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: Array<{ key: string; label: string; stacked: boolean }>;
  /** True when categories were dropped to keep the chart readable. */
  clipped: boolean;
};

export const MAX_CATEGORIES = 40;
export const MAX_STACKS = 6;
const X = "__x";

function numberOf(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Category label for a cell (null becomes "(none)"). */
function label(value: unknown): string {
  return value === null || value === undefined || value === "" ? "(none)" : String(value);
}

function singleLevel(result: ReportResult, groupKey: string): ChartSpec {
  const numeric = result.columns.filter((c) => c.key !== groupKey && (c.type === "money" || c.type === "number"));
  const first = numeric[0];
  const series = numeric.filter((c) => c.type === first?.type).slice(0, 3);
  const rows = result.rows.slice(0, MAX_CATEGORIES);
  return {
    xKey: X,
    data: rows.map((r) =>
      Object.fromEntries([[X, label(r[groupKey])], ...series.map((s) => [s.key, numberOf(r[s.key])])]),
    ),
    series: series.map((s) => ({ key: s.key, label: s.label, stacked: false })),
    clipped: result.rows.length > rows.length,
  };
}

function twoLevel(result: ReportResult, outer: string, inner: string): ChartSpec {
  const measure = result.columns.find(
    (c) => c.key !== outer && c.key !== inner && (c.type === "money" || c.type === "number"),
  );
  if (!measure) return { xKey: X, data: [], series: [], clipped: false };
  const weight = new Map<string, number>();
  for (const r of result.rows)
    weight.set(label(r[inner]), (weight.get(label(r[inner])) ?? 0) + Math.abs(numberOf(r[measure.key])));
  const ranked = [...weight.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const top = ranked.slice(0, MAX_STACKS);
  const hasOther = ranked.length > MAX_STACKS;
  const stackKey = (name: string) => (top.includes(name) ? `s${top.indexOf(name)}` : "other");

  const categories: string[] = [];
  const byCategory = new Map<string, Record<string, string | number>>();
  for (const r of result.rows) {
    const x = label(r[outer]);
    if (!byCategory.has(x)) {
      categories.push(x);
      byCategory.set(x, { [X]: x });
    }
    const point = byCategory.get(x)!;
    const key = stackKey(label(r[inner]));
    point[key] = Math.round(((numberOf(point[key]) || 0) + numberOf(r[measure.key])) * 100) / 100;
  }
  const kept = categories.slice(0, MAX_CATEGORIES);
  const series = top.map((name, i) => ({ key: `s${i}`, label: name, stacked: true }));
  if (hasOther) series.push({ key: "other", label: "Other", stacked: true });
  const data = kept.map((x) => {
    const point = byCategory.get(x)!;
    for (const s of series) if (!(s.key in point)) point[s.key] = 0;
    return point;
  });
  return { xKey: X, data, series, clipped: categories.length > kept.length };
}

function detail(result: ReportResult): ChartSpec {
  const category = result.columns.find((c) => c.type === "text" || c.type === "date" || c.type === "enum");
  if (!category) return { xKey: X, data: [], series: [], clipped: false };
  return singleLevel(result, category.key);
}

export function buildChart(result: ReportResult, definition: ReportDefinition): ChartSpec {
  if (definition.groupBy.length >= 2)
    return twoLevel(result, definition.groupBy[0].column, definition.groupBy[1].column);
  if (definition.groupBy.length === 1) return singleLevel(result, definition.groupBy[0].column);
  return detail(result);
}
