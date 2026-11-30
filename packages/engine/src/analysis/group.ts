import {
  measureKey, type Aggregate, type Cell, type ColumnType, type GroupKey,
  type Measure, type ReportDefinition, type Row,
} from "./types";
import {
  compare, filsOf, groupValue, isEmpty, meanFils, numberOf, round2,
} from "./values";

function moneyAggregate(cells: readonly Cell[], agg: Aggregate): Cell {
  const v = cells.map(filsOf).filter((x): x is bigint => x !== null);
  if (v.length === 0) return agg === "sum" ? 0n : null;
  if (agg === "min" || agg === "max") {
    return v.reduce((m, x) => (agg === "min" ? x < m : x > m) ? x : m);
  }
  const sum = v.reduce((a, b) => a + b, 0n);
  return agg === "sum" ? sum : meanFils(sum, v.length);
}

function numberAggregate(cells: readonly Cell[], agg: Aggregate): Cell {
  const v = cells.map(numberOf).filter((x): x is number => x !== null);
  if (v.length === 0) return agg === "sum" ? 0 : null;
  if (agg === "min") return Math.min(...v);
  if (agg === "max") return Math.max(...v);
  const sum = v.reduce((a, b) => a + b, 0);
  return round2(agg === "sum" ? sum : sum / v.length);
}

/**
 * One aggregate over a list of cells. Empty cells are ignored except
 * by count. Money stays bigint fils end to end: a mean is rounded half
 * away from zero in whole fils. Numbers are rounded to two decimals.
 */
export function aggregate(
  cells: readonly Cell[], agg: Aggregate, type: ColumnType = "number",
): Cell {
  if (agg === "count") return cells.length;
  return type === "money" ? moneyAggregate(cells, agg)
    : numberAggregate(cells, agg);
}

/** Cells of a measure's source column for the rows of one group. */
const cellsOf = (rows: readonly Row[], column: string): Cell[] =>
  rows.map((r) => r[column] ?? null);

/** The measures to compute: the chosen ones, else a count of rows. */
export function effectiveMeasures(
  groupBy: readonly GroupKey[], measures: readonly Measure[],
): Measure[] {
  if (measures.length > 0) return [...measures];
  const first = groupBy[0];
  return first === undefined ? [] : [{ column: first.column, agg: "count" }];
}

/** Groups rows by up to two keys and computes each measure per group. */
export function groupRows(
  rows: readonly Row[], groupBy: readonly GroupKey[],
  measures: readonly Measure[],
  typeOf: (column: string) => ColumnType = () => "number",
): Record<string, Cell>[] {
  const effective = effectiveMeasures(groupBy, measures);
  const buckets = new Map<string, { keys: (string | null)[]; rows: Row[] }>();
  for (const row of rows) {
    const keys = groupBy.map((g) => groupValue(row, g));
    const id = JSON.stringify(keys);
    const b = buckets.get(id) ?? { keys, rows: [] };
    b.rows.push(row);
    buckets.set(id, b);
  }
  return [...buckets.values()].map(({ keys, rows: members }) => {
    const out: Record<string, Cell> = {};
    groupBy.forEach((g, i) => { out[g.column] = keys[i] ?? null; });
    for (const m of effective) {
      out[measureKey(m)] = aggregate(cellsOf(members, m.column), m.agg,
        typeOf(m.column));
    }
    return out;
  });
}

export function sortRows<T extends Row>(
  rows: readonly T[], sort: ReportDefinition["sort"],
): T[] {
  if (sort === undefined) return [...rows];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[sort.key] ?? null;
    const y = b[sort.key] ?? null;
    if (isEmpty(x) || isEmpty(y)) return compare(x, y); // empties last
    return sign * compare(x, y);
  });
}
