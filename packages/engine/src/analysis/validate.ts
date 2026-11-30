import { EngineError } from "../errors";
import {
  AGGREGATES, BUCKETS, MAX_FILTERS, MAX_GROUP_LEVELS, MAX_IN_VALUES,
  MAX_MEASURES, MAX_RESULT_ROWS, MAX_TEXT_VALUE, OPS_BY_TYPE, measureKey,
  type ColumnMeta, type DatasetMeta, type Filter, type GroupKey,
  type Measure, type ReportDefinition,
} from "./types";
import { isDateValue } from "./dates";
import { isAmountType, parseFilsText } from "./values";

const fail = (code: string, detail: Record<string, string>): never => {
  throw new EngineError(code, code, detail);
};

function columnOf(ds: DatasetMeta, key: string, what: string): ColumnMeta {
  const c = ds.columns.find((x) => x.key === key);
  return c ?? fail("ANALYSIS_UNKNOWN_COLUMN", { what, column: key });
}

function checkValue(value: string | undefined, c: ColumnMeta): string {
  const v = value?.trim() ?? "";
  if (c.type === "money") {
    return parseFilsText(v) === null
      ? fail("ANALYSIS_BAD_AMOUNT", { column: c.key }) : v;
  }
  if (c.type === "number") {
    return v === "" || !Number.isFinite(Number(v))
      ? fail("ANALYSIS_BAD_NUMBER", { column: c.key }) : v;
  }
  if (c.type === "date") {
    return isDateValue(v)
      ? v : fail("ANALYSIS_BAD_DATE", { column: c.key });
  }
  if (c.type === "enum") {
    return c.options?.includes(value ?? "") === true
      ? (value ?? "") : fail("ANALYSIS_BAD_ENUM", { column: c.key });
  }
  return v === "" ? fail("ANALYSIS_NEED_VALUE", { column: c.key })
    : v.slice(0, MAX_TEXT_VALUE);
}

function validateFilter(ds: DatasetMeta, f: Filter): Filter {
  const c = columnOf(ds, f.column, "filter");
  if (!OPS_BY_TYPE[c.type].includes(f.op)) {
    fail("ANALYSIS_OP_NOT_FOR_TYPE", { column: c.key, op: f.op });
  }
  if (f.op === "empty" || f.op === "notEmpty") {
    return { column: c.key, op: f.op };
  }
  if (f.op === "in") {
    const values = (f.values ?? []).map((v) => checkValue(v, c));
    if (values.length === 0) fail("ANALYSIS_NEED_VALUE", { column: c.key });
    return { column: c.key, op: "in", values: values.slice(0, MAX_IN_VALUES) };
  }
  const value = checkValue(f.value, c);
  if (f.op === "between") {
    return { column: c.key, op: "between", value,
      value2: checkValue(f.value2, c) };
  }
  return { column: c.key, op: f.op, value };
}

function validateGroup(ds: DatasetMeta, g: GroupKey): GroupKey {
  const c = columnOf(ds, g.column, "group");
  if (isAmountType(c)) fail("ANALYSIS_GROUP_AMOUNT", { column: c.key });
  if (c.type !== "date") return { column: c.key };
  const bucket = g.bucket ?? "month";
  if (!BUCKETS.includes(bucket)) {
    fail("ANALYSIS_GROUP_BUCKET", { column: c.key });
  }
  return { column: c.key, bucket };
}

function validateMeasure(ds: DatasetMeta, m: Measure): Measure {
  if (!AGGREGATES.includes(m.agg)) {
    fail("ANALYSIS_MEASURE_AGG", { agg: String(m.agg) });
  }
  const c = columnOf(ds, m.column, "measure");
  if (!isAmountType(c) && m.agg !== "count") {
    fail("ANALYSIS_MEASURE_NOT_AMOUNT", { column: c.key, agg: m.agg });
  }
  return { column: c.key, agg: m.agg };
}

/** Removes repeats, keeping the first, by a key. */
function unique<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((i) => seen.has(key(i)) ? false
    : (seen.add(key(i)), true));
}

function cleanSort(s: ReportDefinition["sort"], ok: Set<string>)
  : ReportDefinition["sort"] {
  if (s === undefined || !ok.has(s.key)) return undefined;
  return { key: s.key, dir: s.dir === "asc" ? "asc" : "desc" };
}

function cleanLimit(n: number | undefined): number | undefined {
  return n !== undefined && Number.isInteger(n) && n > 0
    ? Math.min(n, MAX_RESULT_ROWS) : undefined;
}

/**
 * Checks an untrusted definition against the dataset's columns and
 * returns a clean copy. Every column, operator, group key and measure
 * must be one the dataset offers. Failures throw EngineError with a
 * stable ANALYSIS_* code; wording is in messages.ts.
 */
export function validateDefinition(ds: DatasetMeta, raw: ReportDefinition)
  : ReportDefinition {
  if (raw.dataset !== ds.key) fail("ANALYSIS_DATASET_MISMATCH", {});
  const columns = unique(raw.columns ?? [], (c) => c)
    .map((k) => columnOf(ds, k, "column").key);
  const filters = (raw.filters ?? []).slice(0, MAX_FILTERS)
    .map((f) => validateFilter(ds, f));
  const groupBy = unique((raw.groupBy ?? [])
    .map((g) => validateGroup(ds, g)), (g) => g.column);
  if (groupBy.length > MAX_GROUP_LEVELS) fail("ANALYSIS_GROUP_LEVELS", {});
  const measures = unique((raw.measures ?? [])
    .map((m) => validateMeasure(ds, m)), measureKey).slice(0, MAX_MEASURES);
  if (groupBy.length === 0 && columns.length === 0) {
    fail("ANALYSIS_NO_COLUMNS", {});
  }
  const ok = new Set([...columns, ...groupBy.map((g) => g.column),
    ...measures.map(measureKey)]);
  return { dataset: ds.key, columns, filters, groupBy, measures,
    sort: cleanSort(raw.sort, ok), limit: cleanLimit(raw.limit),
    chart: raw.chart === "bar" || raw.chart === "line" ? raw.chart : "none" };
}
