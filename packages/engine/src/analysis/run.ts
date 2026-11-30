import { EngineError } from "../errors";
import {
  MAX_RESULT_ROWS, measureKey, type Cell, type ColumnMeta, type DatasetMeta,
  type ReportDefinition, type ReportResult, type ResultColumn, type Row,
} from "./types";
import { applyFilters } from "./filter";
import { aggregate, effectiveMeasures, groupRows, sortRows } from "./group";
import { filsOf, isAmountType, numberOf, round2 } from "./values";

function col(ds: DatasetMeta, key: string): ColumnMeta {
  const c = ds.columns.find((x) => x.key === key);
  if (c === undefined) {
    throw new EngineError("ANALYSIS_UNKNOWN_COLUMN", "Unknown column",
      { what: "column", column: key });
  }
  return c;
}

/** The columns a result has, in order: groups then measures. */
export function resultColumns(ds: DatasetMeta, def: ReportDefinition)
  : ResultColumn[] {
  if (def.groupBy.length === 0) {
    return def.columns.map((k) => {
      const c = col(ds, k);
      return { key: c.key, label: c.label, type: c.type };
    });
  }
  const groups = def.groupBy.map((g): ResultColumn => {
    const c = col(ds, g.column);
    return g.bucket === undefined
      ? { key: c.key, label: c.label, type: c.type }
      : { key: c.key, label: c.label, type: "text", bucket: g.bucket };
  });
  const measures = effectiveMeasures(def.groupBy, def.measures)
    .map((m): ResultColumn => {
      const c = col(ds, m.column);
      return { key: measureKey(m), label: c.label, agg: m.agg,
        type: m.agg === "count" ? "number" : c.type };
    });
  return [...groups, ...measures];
}

/** Adds up a result column across rows: fils stay bigint. */
function sumColumn(rows: readonly Row[], key: string, money: boolean)
  : bigint | number {
  if (money) {
    return rows.reduce<bigint>((a, r) => a + (filsOf(r[key]) ?? 0n), 0n);
  }
  return round2(rows.reduce((a, r) => a + (numberOf(r[key]) ?? 0), 0));
}

/**
 * Totals under the table: sums and counts add up; a mean, lowest or
 * highest is recomputed over the matching rows, not added.
 */
function totalsOf(
  ds: DatasetMeta, columns: readonly ResultColumn[], out: readonly Row[],
  filtered: readonly Row[], grouped: boolean,
): Record<string, bigint | number> {
  const totals: Record<string, bigint | number> = {};
  for (const c of columns) {
    if (!isAmountType(c)) continue;
    const money = c.type === "money";
    const source = c.agg === undefined ? c.key
      : c.key.slice(c.key.indexOf(":") + 1);
    const agg = c.agg ?? "sum";
    if (grouped && agg !== "sum" && agg !== "count") {
      const v = aggregate(filtered.map((r) => r[source] ?? null), agg,
        col(ds, source).type);
      if (v !== null && typeof v !== "string") totals[c.key] = v;
    } else if (grouped) {
      totals[c.key] = sumColumn(out, c.key, money);
    } else {
      const v = aggregate(filtered.map((r) => r[source] ?? null), "sum",
        col(ds, source).type);
      totals[c.key] = typeof v === "bigint" || typeof v === "number"
        ? v : money ? 0n : 0;
    }
  }
  return totals;
}

/** Runs a validated definition over a dataset's rows. */
export function runDefinition(
  ds: DatasetMeta, def: ReportDefinition, rows: readonly Row[],
  today: string,
): ReportResult {
  const filtered = applyFilters(rows, ds, def.filters, today);
  const grouped = def.groupBy.length > 0;
  const columns = resultColumns(ds, def);
  const typeOf = (k: string) => col(ds, k).type;
  const first = def.groupBy[0];
  let out: Row[] = grouped
    ? groupRows(filtered, def.groupBy, def.measures, typeOf) : filtered;
  const sort = def.sort ?? (first === undefined ? undefined
    : { key: first.column, dir: "asc" as const });
  out = sortRows(out, sort);
  const totals = totalsOf(ds, columns, out, filtered, grouped);
  const cap = Math.min(def.limit ?? MAX_RESULT_ROWS, MAX_RESULT_ROWS);
  const keys = columns.map((c) => c.key);
  const shown = out.slice(0, cap).map((r) => Object.fromEntries(
    keys.map((k): [string, Cell] => [k, r[k] ?? null])));
  return { columns, rows: shown, totals, matched: filtered.length,
    truncated: out.length > MAX_RESULT_ROWS && cap === MAX_RESULT_ROWS,
    grouped };
}
