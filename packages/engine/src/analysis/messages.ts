import type { Aggregate, FilterOp } from "./types";
import { AR } from "./messages-ar";

export { AR };

/**
 * Wording for the analysis engine. The engine returns stable codes
 * (EngineError.code, ResultColumn.agg, null for an empty group) and
 * these tables turn them into words. Placeholders are `{name}` and are
 * the same in both languages.
 */
export type Lang = "en" | "ar";
export type MessageTable = Readonly<Record<string, string>>;

export const EN: MessageTable = {
  ANALYSIS_DATASET_MISMATCH:
    "The report does not match its dataset. Start a new report.",
  ANALYSIS_UNKNOWN_COLUMN: "{what}: \"{column}\" is not a column here.",
  ANALYSIS_BAD_AMOUNT: "Filter on {column}: enter an amount such as 1250.50.",
  ANALYSIS_BAD_NUMBER: "Filter on {column}: enter a number.",
  ANALYSIS_BAD_DATE: "Filter on {column}: choose a date.",
  ANALYSIS_BAD_ENUM: "Filter on {column}: choose one of the listed values.",
  ANALYSIS_NEED_VALUE: "Filter on {column}: enter at least one value.",
  ANALYSIS_OP_NOT_FOR_TYPE:
    "Filter on {column}: \"{op}\" does not apply to this kind of column.",
  ANALYSIS_GROUP_AMOUNT:
    "{column} is an amount; group by a name, status or date instead.",
  ANALYSIS_GROUP_BUCKET: "Group {column} by month, quarter or year.",
  ANALYSIS_GROUP_LEVELS: "Group by at most two columns.",
  ANALYSIS_MEASURE_AGG:
    "A figure can be a total, count, average, lowest or highest.",
  ANALYSIS_MEASURE_NOT_AMOUNT:
    "{column} is not an amount, so it can only be counted.",
  ANALYSIS_NO_COLUMNS: "Choose at least one column to show.",
  ANALYSIS_BAD_DATE_VALUE: "\"{value}\" is not a date. Use 2026-01-31.",
  none: "(none)",
  other: "Other",
  total: "Total",
  count: "Count",
  "agg.sum": "Total",
  "agg.count": "Count",
  "agg.avg": "Average",
  "agg.min": "Lowest",
  "agg.max": "Highest",
  "op.eq": "is",
  "op.neq": "is not",
  "op.contains": "contains",
  "op.in": "is one of",
  "op.between": "is between",
  "op.gt": "is more than",
  "op.lt": "is less than",
  "op.empty": "is empty",
  "op.notEmpty": "is not empty",
};

export const TABLES: Record<Lang, MessageTable> = { en: EN, ar: AR };

/** Fills `{name}` placeholders from a detail record. */
export function fill(text: string, detail: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => detail[k] ?? m);
}

/** The words for an engine error code, or the code itself if unknown. */
export function sayError(
  code: string, detail: Record<string, string>, lang: Lang,
): string {
  const text = TABLES[lang][code];
  return text === undefined ? code : fill(text, detail);
}

export const aggWord = (a: Aggregate, lang: Lang): string =>
  TABLES[lang][`agg.${a}`] ?? a;
export const opWord = (op: FilterOp, lang: Lang): string =>
  TABLES[lang][`op.${op}`] ?? op;

/** Heading of a measure column: "Total <label>" or "Count". */
export function measureHeading(
  agg: Aggregate, label: string, lang: Lang, onlyCount: boolean,
): string {
  if (agg === "count" && onlyCount) return aggWord("count", lang);
  const word = aggWord(agg, lang);
  return `${word} ${label}`;
}
