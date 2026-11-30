import { EngineError } from "../errors";
import {
  type Cell, type ColumnMeta, type DatasetMeta, type Filter,
  type ReportDefinition, type Row,
} from "./types";
import { resolveDateValue } from "./dates";
import {
  compare, filsOf, isEmpty, numberOf, parseFilsText,
} from "./values";

type Predicate = (row: Row) => boolean;

/** The filter value in the column's own terms. */
function operand(value: string, c: ColumnMeta, today: string): Cell {
  if (c.type === "money") {
    return parseFilsText(value) ?? bad(c.key);
  }
  if (c.type === "number") return Number(value);
  if (c.type === "date") return resolveDateValue(value, today);
  return value;
}

function bad(column: string): never {
  throw new EngineError("ANALYSIS_BAD_AMOUNT", "Not an amount", { column });
}

/** A cell in the same terms as an operand, for comparing. */
function cellFor(row: Row, c: ColumnMeta): Cell {
  const cell = row[c.key] ?? null;
  if (c.type === "money") return filsOf(cell);
  if (c.type === "number") return numberOf(cell);
  return isEmpty(cell) ? null : cell;
}

const lower = (cell: Cell): string => String(cell ?? "").toLowerCase();

function presence(f: Filter, c: ColumnMeta, today: string)
  : Predicate | null {
  if (f.op === "empty") return (r) => isEmpty(r[c.key]);
  if (f.op === "notEmpty") return (r) => !isEmpty(r[c.key]);
  if (f.op !== "in") return null;
  const set = new Set((f.values ?? []).map((v) =>
    lower(operand(v, c, today))));
  return (r) => !isEmpty(r[c.key]) && set.has(lower(cellFor(r, c)));
}

function equality(c: ColumnMeta, value: Cell, negate: boolean): Predicate {
  const exact = c.type === "number" || c.type === "money";
  const equal: Predicate = exact
    ? (r) => cellFor(r, c) === value
    : (r) => lower(cellFor(r, c)) === lower(value);
  return negate ? (r) => !equal(r) : equal;
}

/** Builds a predicate for one (validated) filter. */
export function filterPredicate(f: Filter, c: ColumnMeta, today: string)
  : Predicate {
  const p = presence(f, c, today);
  if (p !== null) return p;
  const value = operand(f.value ?? "", c, today);
  const has = (r: Row): boolean => !isEmpty(r[c.key]);
  const at = (r: Row): Cell => cellFor(r, c);
  switch (f.op) {
    case "eq":
    case "neq":
      return equality(c, value, f.op === "neq");
    case "contains": {
      const needle = lower(value);
      return (r) => lower(r[c.key] ?? null).includes(needle);
    }
    case "gt": return (r) => has(r) && compare(at(r), value) > 0;
    case "lt": return (r) => has(r) && compare(at(r), value) < 0;
    case "between": {
      const upper = operand(f.value2 ?? "", c, today);
      return (r) => has(r) && compare(at(r), value) >= 0 &&
        compare(at(r), upper) <= 0;
    }
    default: return () => true;
  }
}

export function applyFilters(
  rows: readonly Row[], ds: DatasetMeta, filters: readonly Filter[],
  today: string,
): Row[] {
  const preds = filters.map((f) => {
    const c = ds.columns.find((x) => x.key === f.column);
    if (c === undefined) {
      throw new EngineError("ANALYSIS_UNKNOWN_COLUMN", "Unknown column",
        { what: "filter", column: f.column });
    }
    return filterPredicate(f, c, today);
  });
  return preds.length === 0 ? [...rows]
    : rows.filter((r) => preds.every((p) => p(r)));
}

/**
 * The date range a definition's filters put on the dataset's date
 * column, so a data source can be narrowed before rows are loaded.
 * Only between, gt, lt and eq count. ISO dates compare as text.
 */
export function dateRangeOf(
  def: ReportDefinition, dateColumn: string | undefined, today: string,
): { from?: string; to?: string } {
  const range: { from?: string; to?: string } = {};
  if (dateColumn === undefined) return range;
  const later = (a: string | undefined, b: string): string =>
    a !== undefined && a > b ? a : b;
  const earlier = (a: string | undefined, b: string): string =>
    a !== undefined && a < b ? a : b;
  for (const f of def.filters) {
    if (f.column !== dateColumn || f.value === undefined || f.value === "") {
      continue;
    }
    const value = resolveDateValue(f.value, today);
    if (f.op === "gt" || f.op === "between" || f.op === "eq") {
      range.from = later(range.from, value);
    }
    if (f.op === "lt" || f.op === "eq") range.to = earlier(range.to, value);
    if (f.op === "between" && f.value2 !== undefined && f.value2 !== "") {
      range.to = earlier(range.to, resolveDateValue(f.value2, today));
    }
  }
  return range;
}
