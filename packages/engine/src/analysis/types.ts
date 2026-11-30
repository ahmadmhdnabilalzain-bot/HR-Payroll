/**
 * Shapes shared by the grouping, aggregation, pivot and chart engine.
 * Plain types and constants only. A money cell is a bigint of fils; a
 * number cell is a JS number; a date is YYYY-MM-DD text.
 */

export type ColumnType = "text" | "number" | "money" | "date" | "enum";

/** A cell: text, a number, fils (bigint), a date as text, or empty. */
export type Cell = string | number | bigint | null;
export type Row = Readonly<Record<string, Cell>>;

export interface ColumnMeta {
  key: string;
  /** The dataset's own label, passed through untouched. */
  label: string;
  type: ColumnType;
  /** Enum columns: the allowed values. */
  options?: readonly string[];
}

export interface DatasetMeta {
  key: string;
  label: string;
  /** Date column the "date" shortcut and range narrowing use. */
  dateColumn?: string;
  columns: readonly ColumnMeta[];
}

export const FILTER_OPS = [
  "eq", "neq", "contains", "in", "between", "gt", "lt", "empty", "notEmpty",
] as const;
export type FilterOp = (typeof FILTER_OPS)[number];

/** Which operators each column type accepts. */
export const OPS_BY_TYPE: Record<ColumnType, readonly FilterOp[]> = {
  text: ["eq", "neq", "contains", "in", "empty", "notEmpty"],
  enum: ["eq", "neq", "in", "empty", "notEmpty"],
  number: ["eq", "neq", "gt", "lt", "between", "empty", "notEmpty"],
  money: ["eq", "neq", "gt", "lt", "between", "empty", "notEmpty"],
  date: ["eq", "gt", "lt", "between", "empty", "notEmpty"],
};

/** Money values are AED text with up to two decimals ("1,250.50"). */
export interface Filter {
  column: string;
  op: FilterOp;
  value?: string;
  value2?: string;
  values?: string[];
}

export const BUCKETS = ["month", "quarter", "year"] as const;
export type DateBucket = (typeof BUCKETS)[number];
export interface GroupKey { column: string; bucket?: DateBucket }

export const AGGREGATES = ["sum", "count", "avg", "min", "max"] as const;
export type Aggregate = (typeof AGGREGATES)[number];
export interface Measure { column: string; agg: Aggregate }

export type ChartKind = "bar" | "line" | "none";

export interface ReportDefinition {
  dataset: string;
  /** Columns shown when the report is not grouped. */
  columns: string[];
  filters: Filter[];
  /** Up to two grouping levels. */
  groupBy: GroupKey[];
  measures: Measure[];
  /** Column key, or a measure key ("sum:total"), to sort by. */
  sort?: { key: string; dir: "asc" | "desc" } | undefined;
  /** Keep only the first N rows after sorting (top-N). */
  limit?: number | undefined;
  chart: ChartKind;
}

/* Tuning limits, not legal rules: they keep a result readable and the
 * memory use bounded, so they live here and not in a rule pack. */
export const MAX_RESULT_ROWS = 5000;
export const MAX_GROUP_LEVELS = 2;
export const MAX_FILTERS = 20;
export const MAX_MEASURES = 8;
export const MAX_IN_VALUES = 100;
export const MAX_TEXT_VALUE = 200;

/** What a group key reads as when the cell is empty: null, never words. */
export type GroupCell = string | null;

export interface ResultColumn {
  key: string;
  /** The dataset column's own label (never wording from the engine). */
  label: string;
  type: ColumnType;
  /** Set on a measure column: how it was worked out. */
  agg?: Aggregate;
  /** Set on a date group column: the bucket it was cut into. */
  bucket?: DateBucket;
}

export interface ReportResult {
  columns: ResultColumn[];
  rows: Record<string, Cell>[];
  /** Totals across matching rows, per numeric result column. */
  totals: Record<string, bigint | number>;
  /** Rows that matched the filters (before grouping and the cap). */
  matched: number;
  /** True when more rows matched than are shown. */
  truncated: boolean;
  grouped: boolean;
}

export const measureKey = (m: Measure): string => `${m.agg}:${m.column}`;
