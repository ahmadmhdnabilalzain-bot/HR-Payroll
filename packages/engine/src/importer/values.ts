import { daysInMonth, fromDayNumber, toDayNumber } from "../dates";
import type { ImportRules } from "./rules";

/** Reading dates, numbers, yes/no words and enum words from text. */

/** Lower case, letters and digits only (Arabic kept). */
export function normalizeHeader(header: string): string {
  return header.toLowerCase().normalize("NFKC")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * Western digits for Arabic-Indic and Eastern Arabic ones, and the
 * Arabic decimal and thousands signs for a point and a comma.
 */
export function westernDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, ".").replace(/٬/g, ",");
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8,
  sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

/** Numeric dates written day first (31/10/2025) or month first. */
export type DateOrder = "dmy" | "mdy";

function isoDay(rules: ImportRules, y: number, m: number,
  d: number): string | null {
  if (y < rules.yearMin || y > rules.yearMax || m < 1 || m > 12 || d < 1) {
    return null;
  }
  if (d > daysInMonth(y, m)) return null;
  const p = (n: number, w: number): string => String(n).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

const fullYear = (t: string): number =>
  t.length === 2 ? 2000 + Number(t) : Number(t);

/**
 * A date as ISO text. Reads 2025-10-31, 31/10/2025, 31-10-2025,
 * 31.10.2025, 31-Oct-2025, 31 Oct 2025, and a spreadsheet day count
 * such as 45961 (1899-12-30 is day zero). Month first only when the
 * file is declared "mdy". Anything impossible is null.
 */
export function parseDate(text: string, rules: ImportRules,
  order: DateOrder = "dmy"): string | null {
  const v = westernDigits(text.trim());
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?$/.exec(v);
  if (m) return isoDay(rules, Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?: .*)?$/.exec(v);
  if (m) {
    const [a, b] = order === "mdy" ? [m[2], m[1]] : [m[1], m[2]];
    return isoDay(rules, fullYear(m[3] ?? ""), Number(b), Number(a));
  }
  m = /^(\d{1,2})[\s/-]([A-Za-z]{3,4})[a-z]*[\s/,-]+(\d{2}|\d{4})$/.exec(v);
  const month = m === null ? undefined : MONTHS[(m[2] ?? "").toLowerCase()];
  if (m && month !== undefined) {
    return isoDay(rules, fullYear(m[3] ?? ""), month, Number(m[1]));
  }
  if (/^\d{5}$/.test(v)) {
    const serial = Number(v);
    if (serial >= rules.serialMin && serial <= rules.serialMax) {
      return fromDayNumber(toDayNumber("1899-12-30") + serial);
    }
  }
  return null;
}

/**
 * How the numbers of a file are written. "point": 1,250.50. "comma":
 * 1.250,50. "undeclared": no sign, so a value that reads either way
 * (1,250 or 1.250) is refused instead of guessed.
 */
export type NumberFormat = "point" | "comma" | "undeclared";

/** A file's number format, with one example of each style found. */
export interface NumberContext {
  format: NumberFormat;
  pointExample?: string | undefined;
  commaExample?: string | undefined;
  mixed?: boolean;
  dateOrder?: DateOrder;
}

export type NumberShape =
  "neutral" | "point" | "comma" | "ambiguous" | "invalid";

/** E notation (1.23457E+11): what Excel writes for a rounded number. */
export const SCIENTIFIC = /^-?\d+(?:\.\d+)?[eE][+-]?\d+$/;

function numberCore(text: string):
  { core: string; negative: boolean } | null {
  let value = westernDigits(text.trim())
    .replace(/^(AED|aed|د\.إ)\s*/, "")
    .replace(/\s*(AED|aed)$/, "")
    .replace(/^−/, "-");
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
  if (/\s/.test(value)) {
    if (!/^\d{1,3}([\s ]\d{3})+([.,]\d+)?$/.test(value)) return null;
    value = value.replace(/[\s ]/g, "");
  }
  return { core: value, negative };
}

function shapeOf(core: string): NumberShape {
  if (/^\d+$/.test(core) || /^\d+\.$/.test(core) || /^\.\d+$/.test(core)) {
    return "neutral";
  }
  if (/^[1-9]\d{0,2}\.\d{3}$/.test(core) ||
    /^[1-9]\d{0,2},\d{3}$/.test(core)) return "ambiguous";
  if (/^\d+\.\d+$/.test(core) || /^[1-9]\d{0,2}(,\d{3}){2,}(\.\d+)?$/.test(core)
    || /^[1-9]\d{0,2},\d{3}\.\d+$/.test(core)) return "point";
  if (/^\d+,\d+$/.test(core) || /^[1-9]\d{0,2}(\.\d{3}){2,}(,\d+)?$/.test(core)
    || /^[1-9]\d{0,2}\.\d{3},\d+$/.test(core)) return "comma";
  return "invalid";
}

/** Which format a single cell shows; non-numbers are "invalid". */
export function numberShape(text: string): NumberShape {
  const parts = numberCore(text);
  return parts ? shapeOf(parts.core) : "invalid";
}

function readableIn(shape: NumberShape, format: NumberFormat): boolean {
  if (shape === "invalid") return false;
  if (shape === "ambiguous") return format !== "undeclared";
  if (shape === "point") return format !== "comma";
  if (shape === "comma") return format !== "point";
  return true;
}

/**
 * An amount as a plain decimal string in the given format. Accepts
 * thousands separators, a currency code, grouping spaces and brackets
 * for negatives. A value of the other style, or one that reads two
 * ways in an undeclared format, is null: refused, never guessed.
 */
export function parseNumber(text: string,
  format: NumberFormat = "point"): string | null {
  const parts = numberCore(text);
  if (!parts) return null;
  const shape = shapeOf(parts.core);
  if (!readableIn(shape, format)) return null;
  const asComma = shape === "comma" ||
    (shape === "ambiguous" && format === "comma");
  const plain = asComma
    ? parts.core.replace(/\./g, "").replace(",", ".")
    : parts.core.replace(/,/g, "");
  const normal = plain.startsWith(".") ? `0${plain}`
    : plain.replace(/\.$/, "");
  return parts.negative && Number(normal) !== 0 ? `-${normal}` : normal;
}

/** In a mixed file only the chosen style is read, nothing ambiguous. */
export function readNumber(text: string, context: NumberContext):
  string | null {
  if (context.mixed) {
    const shape = numberShape(text);
    if (shape === "ambiguous") return null;
    if ((shape === "point" || shape === "comma") &&
      shape !== context.format) return null;
  }
  return parseNumber(text, context.format);
}

/**
 * The number format of a file from its number cells: a value only one
 * format can produce decides it. With both styles the more common one
 * wins and the other is refused row by row; on a tie both are refused.
 */
export function detectNumberContext(cells: readonly string[]):
  NumberContext {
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
  const examples = { pointExample, commaExample };
  if (points > 0 && commas > 0) {
    const format = points === commas ? "undeclared"
      : commas > points ? "comma" : "point";
    return { format, ...examples, mixed: true };
  }
  return { format: commas > points ? "comma" : "point", ...examples };
}

const YES = ["yes", "y", "true", "1", "active", "نعم"];
const NO = ["no", "n", "false", "0", "inactive", "لا"];

export function parseBoolean(text: string): boolean | null {
  const value = text.trim().toLowerCase();
  if (YES.includes(value)) return true;
  if (NO.includes(value)) return false;
  return null;
}

/** "Group company", "group_company" both mean GROUP_COMPANY. */
export function matchAllowed(text: string,
  allowed: readonly string[]): string | null {
  const wanted = normalizeHeader(text);
  return allowed.find((v) => normalizeHeader(v) === wanted) ?? null;
}

/** "GROUP_COMPANY" -> "Group company", for lists in messages. */
export function allowedLabel(value: string): string {
  const words = value.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
