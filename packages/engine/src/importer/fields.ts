import { unsafeCell } from "./csv";
import type { ImportRules } from "./rules";
import {
  allowedLabel, matchAllowed, normalizeHeader, numberShape, parseBoolean,
  parseDate, readNumber, SCIENTIFIC, westernDigits, type NumberContext,
} from "./values";

/** Column definitions, header matching and value checking. */
export type ColumnType =
  "text" | "number" | "integer" | "date" | "boolean" | "email" | "enum";

export interface ColumnDef {
  key: string;
  label: string;
  type: ColumnType;
  required?: boolean;
  /** Enum columns: the stored values. */
  allowed?: readonly string[];
  /** Two example values for the template's example rows. */
  example: readonly [string, string];
  /** Other header names an old system or a user might use. */
  aliases?: readonly string[];
  allowNegative?: boolean;
}

/** A checked cell: text, a decimal string, an ISO date, yes/no, empty. */
export type CellValue = string | boolean | null;
export type RowValues = Record<string, CellValue>;

/** A finding: a stable code and string params, never English text. */
export interface Problem { code: string; params: Record<string, string> }
export interface RowProblem extends Problem {
  row: number;
  column: string | null;
}

/** Template column key -> header in the uploaded file. */
export type ColumnMapping = Record<string, string | null>;

/** Tuning limit (not a rule): longest text cell. */
export const MAX_TEXT_LENGTH = 500;

/** A remembered header if the file still has it, else a name match. */
export function autoMap(columns: readonly ColumnDef[],
  headers: readonly string[],
  remembered?: ColumnMapping | null): ColumnMapping {
  const used = new Set<string>();
  const byNormal = new Map(headers.map((h) => [normalizeHeader(h), h]));
  const mapping: ColumnMapping = {};
  for (const column of columns) {
    const previous = remembered?.[column.key];
    let match = previous !== undefined && previous !== null &&
      headers.includes(previous) && !used.has(previous) ? previous : null;
    if (match === null) {
      const names = [column.label, column.key, ...(column.aliases ?? [])]
        .map(normalizeHeader);
      match = names.map((n) => byNormal.get(n)).find((h) =>
        h !== undefined && !used.has(h)) ?? null;
    }
    if (match !== null) used.add(match);
    mapping[column.key] = match;
  }
  return mapping;
}

/** Labels of required columns the mapping leaves without a header. */
export function missingRequired(columns: readonly ColumnDef[],
  mapping: ColumnMapping): string[] {
  return columns.filter((c) => c.required === true && !mapping[c.key])
    .map((c) => c.label);
}

/** The mapped cells of one file row, trimmed, formula guard undone. */
export function pickCells(headers: readonly string[],
  cells: readonly string[],
  mapping: ColumnMapping): Record<string, string> {
  const index = new Map(headers.map((h, i) => [h, i]));
  const out: Record<string, string> = {};
  for (const [key, header] of Object.entries(mapping)) {
    const at = header === null ? undefined : index.get(header);
    out[key] = at === undefined ? ""
      : unsafeCell((cells[at] ?? "").trim());
  }
  return out;
}

const p = (code: string, params: Record<string, string> = {}): Problem =>
  ({ code, params });

/** Why a value that is not a number in the file's format was refused. */
function numberProblem(text: string, context: NumberContext): Problem {
  const shape = numberShape(text);
  const { format, pointExample, commaExample } = context;
  const value = text;
  if (context.mixed && (shape === "ambiguous" ||
    (format === "undeclared" && (shape === "point" || shape === "comma")))) {
    return p("IMPORT_NUMBER_MIXED", { value,
      pointExample: pointExample ?? "", commaExample: commaExample ?? "" });
  }
  if (shape === "comma" && format === "point") {
    return pointExample === undefined ? p("IMPORT_NUMBER_COMMA_DECIMAL",
      { value }) : p("IMPORT_NUMBER_COMMA_DECIMAL_EG",
      { value, example: pointExample });
  }
  if (shape === "point" && format === "comma") {
    return commaExample === undefined ? p("IMPORT_NUMBER_POINT_DECIMAL",
      { value }) : p("IMPORT_NUMBER_POINT_DECIMAL_EG",
      { value, example: commaExample });
  }
  if (shape === "ambiguous") {
    const digits = text.trim().replace(/[^\d]/g, "");
    return p("IMPORT_NUMBER_AMBIGUOUS", { value, whole: digits,
      decimal: `${digits.slice(0, -3)}.${digits.slice(-3)}` });
  }
  if (SCIENTIFIC.test(westernDigits(text.trim()))) {
    return p("IMPORT_NUMBER_E_NOTATION", { value });
  }
  return p("IMPORT_NOT_NUMBER", { value });
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_NUMBERS: NumberContext = { format: "point" };

function checkNumber(column: ColumnDef, text: string,
  numbers: NumberContext): { value: CellValue } | { problem: Problem } {
  const number = readNumber(text, numbers);
  if (number === null) return { problem: numberProblem(text, numbers) };
  if (column.type === "integer" && !/^-?\d+$/.test(number)) {
    return { problem: p("IMPORT_NOT_WHOLE",
      { column: column.label, value: text }) };
  }
  if (column.allowNegative !== true && number.startsWith("-")) {
    return { problem: p("IMPORT_NEGATIVE", { column: column.label }) };
  }
  return { value: number };
}

/**
 * One cell against its column: the value, or a problem code. Dates
 * come back as ISO text. `rules` supplies the date limits.
 */
export function checkCell(column: ColumnDef, raw: string,
  rules: ImportRules, numbers: NumberContext = DEFAULT_NUMBERS):
  { value: CellValue } | { problem: Problem } {
  const text = raw.trim();
  if (text === "") {
    return column.required === true
      ? { problem: p("IMPORT_REQUIRED", { column: column.label }) }
      : { value: null };
  }
  switch (column.type) {
    case "text":
      return text.length > MAX_TEXT_LENGTH
        ? { problem: p("IMPORT_TEXT_TOO_LONG", { column: column.label,
          max: String(MAX_TEXT_LENGTH) }) } : { value: text };
    case "email":
      return EMAIL.test(text) ? { value: text.toLowerCase() }
        : { problem: p("IMPORT_NOT_EMAIL", { value: text }) };
    case "number":
    case "integer":
      return checkNumber(column, text, numbers);
    case "date": {
      const date = parseDate(text, rules, numbers.dateOrder);
      if (date !== null) return { value: date };
      return { problem: p(numbers.dateOrder === "mdy"
        ? "IMPORT_NOT_DATE_MDY" : "IMPORT_NOT_DATE_DMY", { value: text }) };
    }
    case "boolean": {
      const flag = parseBoolean(text);
      return flag === null ? { problem: p("IMPORT_NOT_YES_NO",
        { column: column.label, value: text }) } : { value: flag };
    }
    case "enum": {
      const match = matchAllowed(text, column.allowed ?? []);
      return match !== null ? { value: match } : { problem: p(
        "IMPORT_NOT_ALLOWED", { value: text,
          column: column.label.toLowerCase(),
          allowed: (column.allowed ?? []).map(allowedLabel).join(", ") }) };
    }
  }
}

/** Every mapped cell of a row; `rowNo` is the file line (header = 1). */
export function checkRow(columns: readonly ColumnDef[],
  cells: Record<string, string>, rowNo: number, rules: ImportRules,
  numbers?: NumberContext): { values: RowValues; problems: RowProblem[] } {
  const values: RowValues = {};
  const problems: RowProblem[] = [];
  for (const column of columns) {
    const result = checkCell(column, cells[column.key] ?? "", rules,
      numbers);
    if ("problem" in result) {
      problems.push({ ...result.problem, row: rowNo, column: column.label });
    } else values[column.key] = result.value;
  }
  return { values, problems };
}

/** The template's first rows: headers, then the two examples. */
export function templateRows(columns: readonly ColumnDef[]): string[][] {
  return [columns.map((c) => c.label), columns.map((c) => c.example[0]),
    columns.map((c) => c.example[1])];
}
