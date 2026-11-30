/**
 * Shapes shared by the dynamic report engine, the dataset catalogue and the builder screen.
 * Plain types and constants only, so client components can import them.
 */

export type ColumnType = "text" | "number" | "money" | "date" | "enum";

/** A cell value: text, a number, a date as YYYY-MM-DD, or empty. */
export type Cell = string | number | null;
export type Row = Record<string, Cell>;

export type ColumnMeta = {
  key: string;
  label: string;
  type: ColumnType;
  /** Enum columns: the allowed values (shown through `optionLabels` when given). */
  options?: string[];
  optionLabels?: Record<string, string>;
};

export type DatasetMeta = {
  key: string;
  label: string;
  description: string;
  group: string;
  permission: string;
  /** Date column used for the "Date" filter shortcut and to narrow the database query. */
  dateColumn?: string;
  columns: ColumnMeta[];
  /** Columns ticked when a new report is started on this dataset. */
  defaultColumns: string[];
};

export const FILTER_OPS = ["eq", "neq", "contains", "in", "between", "gt", "lt", "empty", "notEmpty"] as const;
export type FilterOp = (typeof FILTER_OPS)[number];

export const FILTER_OP_LABELS: Record<FilterOp, string> = {
  eq: "is",
  neq: "is not",
  contains: "contains",
  in: "is one of",
  between: "is between",
  gt: "is more than",
  lt: "is less than",
  empty: "is empty",
  notEmpty: "is not empty",
};

/** Date filters read better with "after" and "before". */
export const DATE_OP_LABELS: Partial<Record<FilterOp, string>> = { eq: "is on", gt: "is after", lt: "is before" };

/** Which operators each column type accepts. */
export const OPS_BY_TYPE: Record<ColumnType, FilterOp[]> = {
  text: ["eq", "neq", "contains", "in", "empty", "notEmpty"],
  enum: ["eq", "neq", "in", "empty", "notEmpty"],
  number: ["eq", "neq", "gt", "lt", "between", "empty", "notEmpty"],
  money: ["eq", "neq", "gt", "lt", "between", "empty", "notEmpty"],
  date: ["eq", "gt", "lt", "between", "empty", "notEmpty"],
};

export type Filter = { column: string; op: FilterOp; value?: string; value2?: string; values?: string[] };

export const BUCKETS = ["month", "quarter", "year"] as const;
export type DateBucket = (typeof BUCKETS)[number];
export type GroupKey = { column: string; bucket?: DateBucket };

export const AGGREGATES = ["sum", "count", "avg", "min", "max"] as const;
export type Aggregate = (typeof AGGREGATES)[number];
export const AGGREGATE_LABELS: Record<Aggregate, string> = {
  sum: "Total",
  count: "Count",
  avg: "Average",
  min: "Lowest",
  max: "Highest",
};
export type Measure = { column: string; agg: Aggregate };

export type ChartKind = "bar" | "line" | "none";

export type ReportDefinition = {
  dataset: string;
  /** Columns shown when the report is not grouped. */
  columns: string[];
  filters: Filter[];
  /** Up to two grouping levels. */
  groupBy: GroupKey[];
  /** Totals per group; with no grouping, totals of these columns are shown under the table. */
  measures: Measure[];
  /** Column key, or a measure key ("sum:total"), to sort by. */
  sort?: { key: string; dir: "asc" | "desc" };
  /** Keep only the first N rows after sorting (top-N reports). */
  limit?: number;
  chart: ChartKind;
};

export const MAX_RESULT_ROWS = 5000;
export const MAX_GROUP_LEVELS = 2;

export type ResultColumn = { key: string; label: string; type: ColumnType };

export type ReportResult = {
  columns: ResultColumn[];
  rows: Row[];
  /** Totals across all matching rows, per numeric result column. */
  totals: Record<string, number>;
  /** Rows that matched the filters (before grouping and the row cap). */
  matched: number;
  /** True when more rows matched than are shown. */
  truncated: boolean;
  grouped: boolean;
};

export function measureKey(measure: Measure): string {
  return `${measure.agg}:${measure.column}`;
}

export function emptyDefinition(dataset: DatasetMeta): ReportDefinition {
  return {
    dataset: dataset.key,
    columns: dataset.defaultColumns,
    filters: [],
    groupBy: [],
    measures: [],
    chart: "none",
  };
}
