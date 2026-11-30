/**
 * The dynamic report engine: pure functions that validate a report definition against a
 * dataset's catalogue, then filter, group, total, sort and cap rows in memory. Nothing here
 * touches the database, so it is unit-tested directly (engine.test.ts).
 */
import { csvCell } from "@/lib/csv";
import { AppError } from "@/server/core/errors";
import {
  AGGREGATES,
  AGGREGATE_LABELS,
  BUCKETS,
  MAX_GROUP_LEVELS,
  MAX_RESULT_ROWS,
  OPS_BY_TYPE,
  measureKey,
  type Cell,
  type ColumnMeta,
  type DatasetMeta,
  type DateBucket,
  type Filter,
  type GroupKey,
  type Measure,
  type ReportDefinition,
  type ReportResult,
  type ResultColumn,
  type Row,
} from "./types";

const invalid = (message: string) => new AppError(message, "VALIDATION");
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const RELATIVE = /^(today|start-of-month|start-of-year|start-of-last-year|-\d{1,4}[dm])$/;

/* ------------------------------------------------------------------ dates */

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Turns a stored date filter value into YYYY-MM-DD. Besides fixed dates, saved reports may use
 * relative values so they stay current: "today", "-30d", "-12m", "start-of-month",
 * "start-of-year", "start-of-last-year".
 */
export function resolveDateValue(value: string, today: Date): string {
  if (ISO_DAY.test(value)) return value;
  const y = today.getUTCFullYear();
  const m = today.getUTCMonth();
  if (value === "today") return isoDay(today);
  if (value === "start-of-month") return isoDay(new Date(Date.UTC(y, m, 1)));
  if (value === "start-of-year") return isoDay(new Date(Date.UTC(y, 0, 1)));
  if (value === "start-of-last-year") return isoDay(new Date(Date.UTC(y - 1, 0, 1)));
  const match = /^-(\d+)([dm])$/.exec(value);
  if (match) {
    const n = Number(match[1]);
    if (match[2] === "d") return isoDay(new Date(Date.UTC(y, m, today.getUTCDate() - n)));
    return isoDay(new Date(Date.UTC(y, m - n, today.getUTCDate())));
  }
  throw invalid(`"${value}" is not a date. Use a date such as 2026-01-31.`);
}

export function isDateValue(value: string): boolean {
  return ISO_DAY.test(value) || RELATIVE.test(value);
}

/** Label of the bucket a YYYY-MM-DD date falls in: "2026-03", "2026 Q1" or "2026". */
export function bucketDate(value: string, bucket: DateBucket): string {
  const year = value.slice(0, 4);
  const month = Number(value.slice(5, 7));
  if (bucket === "year") return year;
  if (bucket === "quarter") return `${year} Q${Math.ceil(month / 3)}`;
  return value.slice(0, 7);
}

/* ------------------------------------------------------------- validation */

function columnOf(dataset: DatasetMeta, key: string, what: string): ColumnMeta {
  const column = dataset.columns.find((c) => c.key === key);
  if (!column) throw invalid(`${what}: "${key}" is not a column of ${dataset.label}.`);
  return column;
}

function checkNumber(value: string | undefined, column: ColumnMeta): string {
  if (value === undefined || value.trim() === "" || !Number.isFinite(Number(value))) {
    throw invalid(`Filter on ${column.label}: enter a number.`);
  }
  return value.trim();
}

function checkDate(value: string | undefined, column: ColumnMeta): string {
  if (!value || !isDateValue(value.trim())) throw invalid(`Filter on ${column.label}: choose a date.`);
  return value.trim();
}

function checkEnum(value: string | undefined, column: ColumnMeta): string {
  if (!value || !column.options?.includes(value))
    throw invalid(`Filter on ${column.label}: choose one of the listed values.`);
  return value;
}

/** Checks one value against the column type, returning it cleaned. */
function checkValue(value: string | undefined, column: ColumnMeta): string {
  if (column.type === "number" || column.type === "money") return checkNumber(value, column);
  if (column.type === "date") return checkDate(value, column);
  if (column.type === "enum") return checkEnum(value, column);
  if (value === undefined || value.trim() === "") throw invalid(`Filter on ${column.label}: enter a value.`);
  return value.trim().slice(0, 200);
}

function validateFilter(dataset: DatasetMeta, filter: Filter): Filter {
  const column = columnOf(dataset, filter.column, "Filter");
  if (!OPS_BY_TYPE[column.type].includes(filter.op)) {
    throw invalid(`Filter on ${column.label}: that comparison does not apply to this kind of column.`);
  }
  if (filter.op === "empty" || filter.op === "notEmpty") return { column: column.key, op: filter.op };
  if (filter.op === "in") {
    const values = (filter.values ?? []).map((v) => checkValue(v, column));
    if (values.length === 0) throw invalid(`Filter on ${column.label}: choose at least one value.`);
    return { column: column.key, op: "in", values: values.slice(0, 100) };
  }
  const value = checkValue(filter.value, column);
  if (filter.op === "between")
    return { column: column.key, op: "between", value, value2: checkValue(filter.value2, column) };
  return { column: column.key, op: filter.op, value };
}

function validateGroup(dataset: DatasetMeta, group: GroupKey): GroupKey {
  const column = columnOf(dataset, group.column, "Group by");
  if (column.type === "number" || column.type === "money")
    throw invalid(`${column.label} is an amount; group by a name, status or date instead.`);
  if (column.type === "date") {
    const bucket = group.bucket ?? "month";
    if (!BUCKETS.includes(bucket)) throw invalid(`Group ${column.label} by month, quarter or year.`);
    return { column: column.key, bucket };
  }
  return { column: column.key };
}

function validateMeasure(dataset: DatasetMeta, measure: Measure): Measure {
  if (!AGGREGATES.includes(measure.agg)) throw invalid("Totals can be a total, count, average, lowest or highest.");
  const column = columnOf(dataset, measure.column, "Totals");
  const numeric = column.type === "number" || column.type === "money";
  if (!numeric && measure.agg !== "count")
    throw invalid(`${column.label} is not an amount, so it can only be counted.`);
  return { column: column.key, agg: measure.agg };
}

/** Removes repeated entries, keeping the first, by a key. */
function unique<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => (seen.has(key(item)) ? false : (seen.add(key(item)), true)));
}

/**
 * Checks an untrusted definition against the dataset's catalogue and returns a clean copy. Every
 * column, operator, group key and total must be one the catalogue offers; nothing else gets through.
 */
export function validateDefinition(dataset: DatasetMeta, raw: ReportDefinition): ReportDefinition {
  if (raw.dataset !== dataset.key) throw invalid("The report does not match its dataset. Start a new report.");
  const columns = unique(raw.columns ?? [], (c) => c).map((key) => columnOf(dataset, key, "Column").key);
  const filters = (raw.filters ?? []).slice(0, 20).map((f) => validateFilter(dataset, f));
  const groupBy = unique(
    (raw.groupBy ?? []).map((g) => validateGroup(dataset, g)),
    (g) => g.column,
  );
  if (groupBy.length > MAX_GROUP_LEVELS) throw invalid("Group by at most two columns.");
  const measures = unique(
    (raw.measures ?? []).map((m) => validateMeasure(dataset, m)),
    measureKey,
  ).slice(0, 8);
  if (groupBy.length === 0 && columns.length === 0) throw invalid("Choose at least one column to show.");
  const sortable = new Set([...columns, ...groupBy.map((g) => g.column), ...measures.map(measureKey)]);
  return {
    dataset: dataset.key,
    columns,
    filters,
    groupBy,
    measures,
    sort: cleanSort(raw.sort, sortable),
    limit: cleanLimit(raw.limit),
    chart: cleanChart(raw.chart),
  };
}

/** A sort only on a column, group or total the report shows. */
function cleanSort(sort: ReportDefinition["sort"], sortable: Set<string>): ReportDefinition["sort"] {
  if (!sort || !sortable.has(sort.key)) return undefined;
  return { key: sort.key, dir: sort.dir === "asc" ? "asc" : "desc" };
}

function cleanLimit(limit: ReportDefinition["limit"]): number | undefined {
  return limit && Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX_RESULT_ROWS) : undefined;
}

function cleanChart(chart: ReportDefinition["chart"]): NonNullable<ReportDefinition["chart"]> {
  return chart === "bar" || chart === "line" ? chart : "none";
}

/* ---------------------------------------------------------------- filters */

const isEmpty = (cell: Cell) => cell === null || cell === "";

function compare(a: Cell, b: Cell): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
}

/** The filter value in the column's own terms: a number, or text/dates as strings. */
function operand(value: string, column: ColumnMeta, today: Date): Cell {
  if (column.type === "number" || column.type === "money") return Number(value);
  if (column.type === "date") return resolveDateValue(value, today);
  return value;
}

function textEquals(cell: Cell, value: Cell): boolean {
  return String(cell ?? "").toLowerCase() === String(value ?? "").toLowerCase();
}

type Predicate = (row: Row) => boolean;

/** Filters that need no comparison value: empty, not empty, and one of a list. */
function presencePredicate(filter: Filter, column: ColumnMeta, today: Date): Predicate | null {
  const key = filter.column;
  if (filter.op === "empty") return (row) => isEmpty(row[key] ?? null);
  if (filter.op === "notEmpty") return (row) => !isEmpty(row[key] ?? null);
  if (filter.op !== "in") return null;
  const set = new Set((filter.values ?? []).map((v) => String(operand(v, column, today)).toLowerCase()));
  return (row) => !isEmpty(row[key] ?? null) && set.has(String(row[key]).toLowerCase());
}

/** Equal / not equal: exact for numbers, case-insensitive for text. */
function equalityPredicate(key: string, column: ColumnMeta, value: Cell, negate: boolean): Predicate {
  const numeric = column.type === "number" || column.type === "money";
  const equal: Predicate = numeric ? (row) => row[key] === value : (row) => textEquals(row[key] ?? null, value);
  return negate ? (row) => !equal(row) : equal;
}

/** Builds a predicate for one (validated) filter. */
export function filterPredicate(filter: Filter, column: ColumnMeta, today: Date): Predicate {
  const presence = presencePredicate(filter, column, today);
  if (presence) return presence;
  const key = filter.column;
  const value = operand(filter.value ?? "", column, today);
  switch (filter.op) {
    case "eq":
    case "neq":
      return equalityPredicate(key, column, value, filter.op === "neq");
    case "contains": {
      const needle = String(value).toLowerCase();
      return (row) =>
        String(row[key] ?? "")
          .toLowerCase()
          .includes(needle);
    }
    case "gt":
      return (row) => !isEmpty(row[key] ?? null) && compare(row[key] ?? null, value) > 0;
    case "lt":
      return (row) => !isEmpty(row[key] ?? null) && compare(row[key] ?? null, value) < 0;
    case "between": {
      const upper = operand(filter.value2 ?? "", column, today);
      return (row) =>
        !isEmpty(row[key] ?? null) && compare(row[key] ?? null, value) >= 0 && compare(row[key] ?? null, upper) <= 0;
    }
    default:
      return () => true;
  }
}

export function applyFilters(rows: Row[], dataset: DatasetMeta, filters: Filter[], today: Date): Row[] {
  const predicates = filters.map((f) => filterPredicate(f, columnOf(dataset, f.column, "Filter"), today));
  return predicates.length === 0 ? rows : rows.filter((row) => predicates.every((p) => p(row)));
}

/**
 * The date range a definition's filters impose on the dataset's main date column, so the
 * database query can be narrowed before rows are loaded. Only `between`, `gt`, `lt` and `eq` count.
 */
export function dateRangeOf(
  definition: ReportDefinition,
  dateColumn: string | undefined,
  today: Date,
): { from?: string; to?: string } {
  const range: { from?: string; to?: string } = {};
  if (!dateColumn) return range;
  // ISO dates compare as text: the latest lower bound and the earliest upper bound win.
  const later = (a: string | undefined, b: string) => (a && a > b ? a : b);
  const earlier = (a: string | undefined, b: string) => (a && a < b ? a : b);
  for (const f of definition.filters) {
    if (f.column !== dateColumn || !f.value) continue;
    const value = resolveDateValue(f.value, today);
    if (f.op === "gt" || f.op === "between" || f.op === "eq") range.from = later(range.from, value);
    if (f.op === "lt" || f.op === "eq") range.to = earlier(range.to, value);
    if (f.op === "between" && f.value2) range.to = earlier(range.to, resolveDateValue(f.value2, today));
  }
  return range;
}

/* --------------------------------------------------------------- grouping */

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Applies one aggregate to a list of cells. Empty cells are ignored except by count. */
export function aggregate(cells: Cell[], agg: Measure["agg"]): number | null {
  if (agg === "count") return cells.length;
  const numbers = cells.filter((c): c is number => typeof c === "number");
  if (numbers.length === 0) return agg === "sum" ? 0 : null;
  if (agg === "sum") return round2(numbers.reduce((a, b) => a + b, 0));
  if (agg === "avg") return round2(numbers.reduce((a, b) => a + b, 0) / numbers.length);
  if (agg === "min") return Math.min(...numbers);
  return Math.max(...numbers);
}

/** The value a row contributes to a grouping level (dates bucketed, empties labelled). */
export function groupValue(row: Row, group: GroupKey): string {
  const cell = row[group.column] ?? null;
  if (isEmpty(cell)) return "(none)";
  if (group.bucket && typeof cell === "string") return bucketDate(cell, group.bucket);
  return String(cell);
}

/** Groups rows by up to two keys and computes each measure per group (count of rows when none). */
export function groupRows(rows: Row[], groupBy: GroupKey[], measures: Measure[]): Row[] {
  const effective = measures.length > 0 ? measures : [{ column: groupBy[0].column, agg: "count" as const }];
  const buckets = new Map<string, { keys: string[]; rows: Row[] }>();
  for (const row of rows) {
    const keys = groupBy.map((g) => groupValue(row, g));
    const id = JSON.stringify(keys);
    const bucket = buckets.get(id) ?? { keys, rows: [] };
    bucket.rows.push(row);
    buckets.set(id, bucket);
  }
  return [...buckets.values()].map(({ keys, rows: members }) => {
    const out: Row = {};
    groupBy.forEach((g, i) => (out[g.column] = keys[i]));
    for (const m of effective)
      out[measureKey(m)] = aggregate(
        members.map((r) => r[m.column] ?? null),
        m.agg,
      );
    return out;
  });
}

export function sortRows(rows: Row[], sort: ReportDefinition["sort"]): Row[] {
  if (!sort) return rows;
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[sort.key] ?? null;
    const y = b[sort.key] ?? null;
    if (x === null || y === null) return compare(x, y); // empties last either way
    return sign * compare(x, y);
  });
}

/* ------------------------------------------------------------------- run */

function resultColumns(dataset: DatasetMeta, definition: ReportDefinition): ResultColumn[] {
  if (definition.groupBy.length === 0) {
    return definition.columns.map((key) => {
      const c = columnOf(dataset, key, "Column");
      return { key: c.key, label: c.label, type: c.type };
    });
  }
  const groups = definition.groupBy.map((g): ResultColumn => {
    const c = columnOf(dataset, g.column, "Group by");
    return { key: c.key, label: g.bucket ? `${c.label} (${g.bucket})` : c.label, type: g.bucket ? "text" : c.type };
  });
  const measures = (
    definition.measures.length > 0
      ? definition.measures
      : [{ column: definition.groupBy[0].column, agg: "count" as const }]
  ).map((m): ResultColumn => {
    const c = columnOf(dataset, m.column, "Totals");
    const counts = definition.measures.filter((x) => x.agg === "count").length;
    const lower = c.label.charAt(0).toLowerCase() + c.label.slice(1);
    const label =
      m.agg === "count" ? (counts <= 1 ? "Count" : `Count of ${lower}`) : `${AGGREGATE_LABELS[m.agg]} ${lower}`;
    return { key: measureKey(m), label, type: m.agg === "count" ? "number" : c.type };
  });
  return [...groups, ...measures];
}

/** Totals under the table: sums of numeric columns (counts and sums add up; averages are recomputed). */
function totalsOf(
  columns: ResultColumn[],
  rows: Row[],
  definition: ReportDefinition,
  filtered: Row[],
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const column of columns) {
    if (column.type !== "number" && column.type !== "money") continue;
    const [agg, source] = column.key.includes(":") ? column.key.split(":") : ["sum", column.key];
    if (definition.groupBy.length > 0 && !["sum", "count"].includes(agg)) {
      const value = aggregate(
        filtered.map((r) => r[source] ?? null),
        agg as Measure["agg"],
      );
      if (value !== null) totals[column.key] = value;
      continue;
    }
    totals[column.key] =
      definition.groupBy.length > 0
        ? round2(rows.reduce((a, r) => a + (Number(r[column.key]) || 0), 0))
        : (aggregate(
            filtered.map((r) => r[source] ?? null),
            "sum",
          ) ?? 0);
  }
  return totals;
}

/** Runs a validated definition over a dataset's rows. */
export function runDefinition(
  dataset: DatasetMeta,
  definition: ReportDefinition,
  rows: Row[],
  today: Date,
): ReportResult {
  const filtered = applyFilters(rows, dataset, definition.filters, today);
  const grouped = definition.groupBy.length > 0;
  const columns = resultColumns(dataset, definition);
  let out = grouped ? groupRows(filtered, definition.groupBy, definition.measures) : filtered;
  out = sortRows(out, definition.sort ?? (grouped ? { key: definition.groupBy[0].column, dir: "asc" } : undefined));
  const totals = totalsOf(columns, out, definition, filtered);
  const cap = Math.min(definition.limit ?? MAX_RESULT_ROWS, MAX_RESULT_ROWS);
  const truncated = out.length > MAX_RESULT_ROWS && cap === MAX_RESULT_ROWS;
  const keys = columns.map((c) => c.key);
  const shown = out.slice(0, cap).map((row) => Object.fromEntries(keys.map((k) => [k, row[k] ?? null])));
  return { columns, rows: shown, totals, matched: filtered.length, truncated, grouped };
}

/* -------------------------------------------------------------------- CSV */

// Cells go through the shared formula-safe writer (src/lib/csv.ts).

/** The result as CSV text with a header row, and a totals row when there are totals. */
export function toCsv(result: ReportResult): string {
  const lines = [result.columns.map((c) => csvCell(c.label)).join(",")];
  for (const row of result.rows) lines.push(result.columns.map((c) => csvCell(row[c.key] ?? null)).join(","));
  if (Object.keys(result.totals).length > 0) {
    lines.push(
      result.columns
        .map((c, i) => (i === 0 ? "Total" : c.key in result.totals ? String(result.totals[c.key]) : ""))
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}
