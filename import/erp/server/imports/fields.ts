/**
 * Column definitions, header matching and value checking for imports. Pure functions: the same
 * rules run on every row of every file and are covered by unit tests.
 */
import { unsafeCell } from "./csv";

export type ColumnType = "text" | "number" | "integer" | "date" | "boolean" | "email" | "enum";

export type ColumnDef = {
  key: string;
  label: string;
  type: ColumnType;
  required?: boolean;
  /** For enum columns: the stored values (matched without regard to case, spaces or underscores). */
  allowed?: readonly string[];
  /** Two example values, used for the template's example rows. */
  example: readonly [string, string];
  /** One line shown under the column on the mapping screen and in the help. */
  hint?: string;
  /** Other header names the old system or a user might use for this column. */
  aliases?: readonly string[];
  /** Numbers: allow values below zero. */
  allowNegative?: boolean;
};

/** A checked cell: text, a decimal number as a string ("1234.50"), a date, a yes/no, or empty. */
export type CellValue = string | Date | boolean | null;
export type RowValues = Record<string, CellValue>;

export type RowProblem = { row: number; column: string | null; message: string };

/** Template column key -> header in the uploaded file (null when not supplied). */
export type ColumnMapping = Record<string, string | null>;

/** Lower case, letters and digits only (Arabic letters kept), so "Customer Code" matches "customer_code". */
export function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Proposes a mapping: a remembered header when the file still has it, otherwise the header whose
 * name matches the column's label, key or one of its aliases. Each header is used at most once.
 */
export function autoMap(columns: readonly ColumnDef[], headers: readonly string[], remembered?: ColumnMapping | null): ColumnMapping {
  const used = new Set<string>();
  const byNormal = new Map(headers.map((header) => [normalizeHeader(header), header]));
  const mapping: ColumnMapping = {};
  for (const column of columns) {
    const previous = remembered?.[column.key];
    let match = previous && headers.includes(previous) && !used.has(previous) ? previous : null;
    if (!match) {
      const names = [column.label, column.key, ...(column.aliases ?? [])].map(normalizeHeader);
      match = names.map((name) => byNormal.get(name)).find((header) => header !== undefined && !used.has(header)) ?? null;
    }
    if (match) used.add(match);
    mapping[column.key] = match;
  }
  return mapping;
}

/** Required columns that the mapping leaves without a file header, by label. */
export function missingRequired(columns: readonly ColumnDef[], mapping: ColumnMapping): string[] {
  return columns.filter((column) => column.required && !mapping[column.key]).map((column) => column.label);
}

/** Pulls the mapped cells of one file row into a record keyed by column key (raw text, trimmed). */
export function pickCells(headers: readonly string[], cells: readonly string[], mapping: ColumnMapping): Record<string, string> {
  const index = new Map(headers.map((header, i) => [header, i]));
  const out: Record<string, string> = {};
  for (const [key, header] of Object.entries(mapping)) {
    const at = header ? index.get(header) : undefined;
    out[key] = at === undefined ? "" : unsafeCell((cells[at] ?? "").trim());
  }
  return out;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function utcDate(year: number, month: number, day: number): Date | null {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 ? date : null;
}

function fullYear(text: string): number {
  const year = Number(text);
  return text.length === 2 ? 2000 + year : year;
}

/**
 * Western digits for Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) ones, and the Arabic decimal and thousands signs
 * (٫ ٬) for a point and a comma, so "١٬٢٥٠٫٥٠" reads as 1,250.50. Other text is unchanged.
 */
export function westernDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");
}

/** Whether numeric dates are written day first (31/10/2025, the UAE way) or month first (10/31/2025, the US way). */
export type DateOrder = "dmy" | "mdy";

/**
 * Reads a date the way UAE offices write them: 2025-10-31, 31/10/2025, 31-10-2025, 31.10.2025,
 * 31-Oct-2025 or 31 Oct 2025 (day before month), or an Excel serial day number such as 45961.
 * A file declared month-first ("mdy", detected on the import preview) reads 10/31/2025 instead.
 */
export function parseDate(text: string, order: DateOrder = "dmy"): Date | null {
  const value = westernDigits(text.trim());
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?$/.exec(value);
  if (m) return utcDate(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?: .*)?$/.exec(value);
  if (m && order === "mdy") return utcDate(fullYear(m[3]), Number(m[1]), Number(m[2]));
  if (m) return utcDate(fullYear(m[3]), Number(m[2]), Number(m[1]));
  m = /^(\d{1,2})[\s/-]([A-Za-z]{3,4})[a-z]*[\s/,-]+(\d{2}|\d{4})$/.exec(value);
  if (m && MONTHS[m[2].toLowerCase()]) return utcDate(fullYear(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1]));
  if (/^\d{5}$/.test(value)) {
    const serial = Number(value);
    if (serial > 20000 && serial < 80000) return new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
  }
  return null;
}

/**
 * How the numbers of a file are written. "point": 1,250.50 (comma groups thousands, point is the
 * decimal). "comma": 1.250,50. "undeclared": the file gives no sign, so a value that could be
 * read either way (1,250 or 1.250) is refused instead of guessed.
 */
export type NumberFormat = "point" | "comma" | "undeclared";

/** A file's number format, with one example of each style found in it (for messages). */
/** How the numbers (and numeric dates) of a file are written: the number format, and the date order chosen on the import preview. */
export type NumberContext = { format: NumberFormat; pointExample?: string; commaExample?: string; mixed?: boolean; dateOrder?: DateOrder };

type NumberShape = "neutral" | "point" | "comma" | "ambiguous" | "invalid";

/** The digits of an amount without sign, brackets, currency or grouping spaces; null when the shape is not a number at all. */
function numberCore(text: string): { core: string; negative: boolean } | null {
  let value = westernDigits(text.trim())
    .replace(/^(AED|aed|د\.إ)\s*/, "")
    .replace(/\s*(AED|aed)$/, "")
    // The minus sign (U+2212) that Word, Numbers and some exports write.
    .replace(/^−/, "-");
  // E notation (1.23457E+11) in text is what Excel writes for a number it shows rounded: refused, never guessed
  // (numberProblem says why). Workbook cells hold the exact number, which the readers write out in full.
  if (SCIENTIFIC.test(value)) return null;
  let negative = false;
  if (/^\(.*\)$/.test(value)) {
    negative = true;
    value = value.slice(1, -1).trim();
  }
  if (value.startsWith("-")) {
    negative = !negative;
    value = value.slice(1).trim();
  }
  // Spaces are only accepted as thousands groups: "12 500", "1 250,50".
  if (/\s/.test(value)) {
    if (!/^\d{1,3}([\s ]\d{3})+([.,]\d+)?$/.test(value)) return null;
    value = value.replace(/[\s ]/g, "");
  }
  return { core: value, negative };
}

/** A number written in E notation: 1.2505E+03, -3e2. */
const SCIENTIFIC = /^-?\d+(?:\.\d+)?[eE][+-]?\d+$/;

/** Which number format a value can only belong to, or whether it fits both ("neutral") or either reading ("ambiguous"). */
function shapeOf(core: string): NumberShape {
  if (/^\d+$/.test(core) || /^\d+\.$/.test(core) || /^\.\d+$/.test(core)) return "neutral";
  if (/^[1-9]\d{0,2}\.\d{3}$/.test(core) || /^[1-9]\d{0,2},\d{3}$/.test(core)) return "ambiguous";
  if (/^\d+\.\d+$/.test(core) || /^[1-9]\d{0,2}(,\d{3}){2,}(\.\d+)?$/.test(core) || /^[1-9]\d{0,2},\d{3}\.\d+$/.test(core)) return "point";
  if (/^\d+,\d+$/.test(core) || /^[1-9]\d{0,2}(\.\d{3}){2,}(,\d+)?$/.test(core) || /^[1-9]\d{0,2}\.\d{3},\d+$/.test(core)) return "comma";
  return "invalid";
}

/** Which format a single cell shows, for working out the format of a file. Anything that is not a number is "invalid". */
export function numberShape(text: string): NumberShape {
  const parts = numberCore(text);
  return parts ? shapeOf(parts.core) : "invalid";
}

/** Whether a value of this shape has exactly one reading in the format: a value of the other style, or an ambiguous one in an undeclared format, has none. */
function readableIn(shape: NumberShape, format: NumberFormat): boolean {
  if (shape === "invalid") return false;
  if (shape === "ambiguous") return format !== "undeclared";
  if (shape === "point") return format !== "comma";
  if (shape === "comma") return format !== "point";
  return true;
}

/**
 * Reads an amount as a plain decimal string in the given format. Accepts thousands separators, a
 * currency code, spaces between thousands and accounting brackets for negatives: "AED 1,250.50"
 * -> "1250.50", "(300)" -> "-300". A value written in the other format ("1250,50" in a point
 * file), or one that could be read two ways in an undeclared format, gives null: it is refused,
 * never guessed. The default is the point format, the one the templates and UAE offices use.
 */
export function parseNumber(text: string, format: NumberFormat = "point"): string | null {
  const parts = numberCore(text);
  if (!parts) return null;
  const shape = shapeOf(parts.core);
  if (!readableIn(shape, format)) return null;
  const asComma = shape === "comma" || (shape === "ambiguous" && format === "comma");
  const plain = asComma ? parts.core.replace(/\./g, "").replace(",", ".") : parts.core.replace(/,/g, "");
  const normal = plain.startsWith(".") ? `0${plain}` : plain.replace(/\.$/, "");
  return parts.negative && Number(normal) !== 0 ? `-${normal}` : normal;
}

/** A cell's number in the file's format; in a file that shows both styles only the style of the chosen format is read, and nothing ambiguous. */
function readNumber(text: string, context: NumberContext): string | null {
  if (context.mixed) {
    const shape = numberShape(text);
    if (shape === "ambiguous" || ((shape === "point" || shape === "comma") && shape !== context.format)) return null;
  }
  return parseNumber(text, context.format);
}

/**
 * Works out the number format of a file from its number cells, as SAP and Oracle ask the user to
 * declare it: a value that only one format can produce ("1,250,000.50", "1250,50") decides it.
 * When both styles occur the more common one wins and the other is refused row by row. With no
 * such value the format stays undeclared, and a value that could mean two things is refused.
 */
export function detectNumberContext(cells: readonly string[]): NumberContext {
  let points = 0;
  let commas = 0;
  let pointExample: string | undefined;
  let commaExample: string | undefined;
  for (const cell of cells) {
    const shape = numberShape(cell);
    if (shape === "point") {
      points += 1;
      pointExample ??= cell.trim();
    } else if (shape === "comma") {
      commas += 1;
      commaExample ??= cell.trim();
    }
  }
  if (points === 0 && commas === 0) return { format: "undeclared" };
  // Both styles in one file: the more common one is kept, the other is refused, and so is any value that could be read either way.
  // With equal numbers of each nothing says which is right, so both are refused.
  if (points > 0 && commas > 0) return { format: points === commas ? "undeclared" : commas > points ? "comma" : "point", pointExample, commaExample, mixed: true };
  return { format: commas > points ? "comma" : "point", pointExample, commaExample };
}

/** Why a value that is not a number in the file's format was refused, in plain words. */
function numberProblem(text: string, context: NumberContext): string {
  const shape = numberShape(text);
  const { format } = context;
  if (context.mixed && (shape === "ambiguous" || (format === "undeclared" && (shape === "point" || shape === "comma")))) {
    return `"${text}" cannot be read: this file writes numbers both ways (for example "${context.pointExample}" with a decimal point and "${context.commaExample}" with a decimal comma), so it is not clear what this one means. Use one number format throughout the file.`;
  }
  if (shape === "comma" && format === "point") {
    const other = context.pointExample ? ` (for example "${context.pointExample}")` : "";
    return `"${text}" uses a comma as the decimal separator, but the other numbers in this file use a point${other}. Use one number format throughout the file.`;
  }
  if (shape === "point" && format === "comma") {
    const other = context.commaExample ? ` (for example "${context.commaExample}")` : "";
    return `"${text}" uses a point as the decimal separator, but the other numbers in this file use a comma${other}. Use one number format throughout the file.`;
  }
  if (shape === "ambiguous") {
    const digits = text.trim().replace(/[^\d]/g, "");
    const decimal = `${digits.slice(0, -3)}.${digits.slice(-3)}`;
    return `"${text}" could mean ${digits} or ${decimal}, and nothing else in this file shows which number format it uses. Write it without the separator, as ${digits} or ${decimal}.`;
  }
  if (SCIENTIFIC.test(westernDigits(text.trim())))
    return `"${text}" is in E notation, which Excel writes when it shows a number rounded, so its last digits may be lost. In Excel format the column as Number (or Text) to show the full value, save, and upload again.`;
  return `"${text}" is not a number.`;
}

export function parseBoolean(text: string): boolean | null {
  const value = text.trim().toLowerCase();
  if (["yes", "y", "true", "1", "active", "نعم"].includes(value)) return true;
  if (["no", "n", "false", "0", "inactive", "لا"].includes(value)) return false;
  return null;
}

/** "Group company", "group_company" and "GROUP COMPANY" all mean GROUP_COMPANY. */
export function matchAllowed(text: string, allowed: readonly string[]): string | null {
  const wanted = normalizeHeader(text);
  return allowed.find((value) => normalizeHeader(value) === wanted) ?? null;
}

/** "GROUP_COMPANY" -> "Group company", for messages and templates. */
export function allowedLabel(value: string): string {
  const words = value.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks one cell against its column; returns the value or a plain-language problem. */
export function checkCell(column: ColumnDef, raw: string, numbers: NumberContext = { format: "point" }): { value: CellValue } | { problem: string } {
  const text = raw.trim();
  if (text === "") {
    return column.required ? { problem: `${column.label} is required.` } : { value: null };
  }
  switch (column.type) {
    case "text":
      return text.length > 500 ? { problem: `${column.label} is longer than 500 characters.` } : { value: text };
    case "email":
      return EMAIL.test(text) ? { value: text.toLowerCase() } : { problem: `"${text}" is not an email address.` };
    case "number":
    case "integer": {
      const number = readNumber(text, numbers);
      if (number === null) return { problem: numberProblem(text, numbers) };
      if (column.type === "integer" && !/^-?\d+$/.test(number)) return { problem: `${column.label} must be a whole number, not "${text}".` };
      if (!column.allowNegative && number.startsWith("-")) return { problem: `${column.label} cannot be negative.` };
      return { value: number };
    }
    case "date": {
      const date = parseDate(text, numbers.dateOrder);
      return date ? { value: date } : { problem: numbers.dateOrder === "mdy" ? `"${text}" is not a date. This file is read month first: write it as 10/31/2025 or 2025-10-31.` : `"${text}" is not a date. Write it as 2025-10-31 or 31/10/2025.` };
    }
    case "boolean": {
      const flag = parseBoolean(text);
      return flag === null ? { problem: `${column.label} must be Yes or No, not "${text}".` } : { value: flag };
    }
    case "enum": {
      const match = matchAllowed(text, column.allowed ?? []);
      return match
        ? { value: match }
        : { problem: `"${text}" is not a valid ${column.label.toLowerCase()}. Use one of: ${(column.allowed ?? []).map(allowedLabel).join(", ")}.` };
    }
  }
}

/** Checks every mapped cell of a row. `rowNo` is the line number in the file (header = 1). */
export function checkRow(columns: readonly ColumnDef[], cells: Record<string, string>, rowNo: number, numbers?: NumberContext): { values: RowValues; problems: RowProblem[] } {
  const values: RowValues = {};
  const problems: RowProblem[] = [];
  for (const column of columns) {
    const result = checkCell(column, cells[column.key] ?? "", numbers);
    if ("problem" in result) problems.push({ row: rowNo, column: column.label, message: result.problem });
    else values[column.key] = result.value;
  }
  return { values, problems };
}

/** Typed readers for a checked row, so loaders do not repeat casts. */
export const read = {
  text: (values: RowValues, key: string): string | null => (typeof values[key] === "string" ? (values[key] as string) : null),
  date: (values: RowValues, key: string): Date | null => (values[key] instanceof Date ? (values[key] as Date) : null),
  flag: (values: RowValues, key: string): boolean | null => (typeof values[key] === "boolean" ? (values[key] as boolean) : null),
  number: (values: RowValues, key: string): number | null => (typeof values[key] === "string" ? Number(values[key]) : null),
};

/** The template's first two rows: headers, then the two examples of each column. */
export function templateRows(columns: readonly ColumnDef[]): string[][] {
  return [columns.map((c) => c.label), columns.map((c) => c.example[0]), columns.map((c) => c.example[1])];
}

/** ISO date for files, or "" when there is none. */
export function isoDay(value: Date | null | undefined): string {
  return value ? value.toISOString().slice(0, 10) : "";
}
