import type { Cell, ReportDefinition, ReportResult } from "./types";
import { filsOf, isEmpty, numberOf, round2 } from "./values";

/** A cross-tab: first group down the side, second group across. */
export interface PivotTable {
  rowColumn: string;
  columnColumn: string;
  /** The measure shown in the cells (the result's first measure). */
  measure: string;
  money: boolean;
  /** Across headings in order of first appearance; null: empty value. */
  columnKeys: (string | null)[];
  rows: { key: string | null; cells: (bigint | number | null)[];
    total: bigint | number | null }[];
  /** Per across heading, then the grand total; null when not additive. */
  columnTotals: (bigint | number | null)[];
  grandTotal: bigint | number | null;
}

const keyOf = (v: Cell | undefined): string | null =>
  isEmpty(v ?? null) ? null : String(v);

type Num = bigint | number;
const plus = (a: Num | null, b: Num, money: boolean): Num => money
  ? (a === null ? 0n : (a as bigint)) + (b as bigint)
  : round2((a === null ? 0 : (a as number)) + (b as number));

/**
 * Pivots a two-level grouped result on its first measure. Cells for a
 * pair of keys that never occurs are null. Totals are filled only for
 * a sum or a count (they add up); for a mean, lowest or highest they
 * are null, since adding such figures would be wrong.
 */
export function pivotResult(r: ReportResult, def: ReportDefinition)
  : PivotTable | null {
  const [outer, inner] = def.groupBy;
  const m = r.columns.find((c) => c.agg !== undefined);
  if (outer === undefined || inner === undefined || m === undefined) {
    return null;
  }
  const money = m.type === "money";
  const additive = m.agg === "sum" || m.agg === "count";
  const columnKeys: (string | null)[] = [];
  const sideKeys: (string | null)[] = [];
  const grid = new Map<string, Num>();
  const cellId = (a: string | null, b: string | null): string =>
    JSON.stringify([a, b]);
  for (const row of r.rows) {
    const a = keyOf(row[outer.column]);
    const b = keyOf(row[inner.column]);
    if (!sideKeys.includes(a)) sideKeys.push(a);
    if (!columnKeys.includes(b)) columnKeys.push(b);
    const v = money ? filsOf(row[m.key]) : numberOf(row[m.key]);
    if (v !== null) grid.set(cellId(a, b), v);
  }
  const lineOf = (cells: (Num | null)[]): Num | null =>
    additive ? cells.reduce<Num | null>(
      (acc, v) => v === null ? acc : plus(acc, v, money), null) : null;
  const rows = sideKeys.map((a) => {
    const cells = columnKeys.map((b) => grid.get(cellId(a, b)) ?? null);
    return { key: a, cells, total: lineOf(cells) };
  });
  const columnTotals = columnKeys.map((_, i) =>
    lineOf(rows.map((row) => row.cells[i] ?? null)));
  return { rowColumn: outer.column, columnColumn: inner.column,
    measure: m.key, money, columnKeys, rows, columnTotals,
    grandTotal: lineOf(rows.map((row) => row.total)) };
}
