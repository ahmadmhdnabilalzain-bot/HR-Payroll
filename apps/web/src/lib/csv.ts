import type { Fils } from "@payroll/engine";
import { demoMark } from "../tenant/demoMark";

/**
 * A cell: text (guarded), a whole number, or an amount in fils (with
 * `signed`, a change: "+" on a rise on screen; the CSV stays a plain
 * number).
 */
export type Cell = string | number | { fils: Fils; signed?: boolean };

/** "933730.94" from fils: a plain number a spreadsheet can add up. */
export function filsDecimal(f: Fils): string {
  const neg = f < 0n;
  const a = neg ? -f : f;
  const frac = String(a % 100n).padStart(2, "0");
  return `${neg ? "-" : ""}${a / 100n}.${frac}`;
}

/** Same rule as the server writer (packages/api/src/http/csv.ts). */
const FORMULA = /^(?:[\t\r]| *[=+\-@＝＋－＠])/;
const NEEDS_QUOTES = /[",;\r\n]/;

/**
 * Text that a spreadsheet would read as a formula gets an apostrophe in
 * front, so it stays text: tab or carriage return first, or a first
 * non-space character of = + - @ or their full-width forms. Our own
 * numbers and amounts are written as plain numbers.
 */
export function guard(text: string): string {
  return FORMULA.test(text) ? `'${text}` : text;
}

/** A semicolon is quoted too, for locales that list with semicolons. */
function quote(v: string): string {
  return NEEDS_QUOTES.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function cellText(c: Cell): string {
  if (typeof c === "number") return String(c);
  // The screen's minus (U+2212) is a plain hyphen in the file.
  if (typeof c === "string") return quote(guard(c.replace(/\u2212/g, "-")));
  return filsDecimal(c.fils);
}

/**
 * RFC 4180 lines (CRLF), with a byte order mark so Excel reads UTF-8.
 * A demo tenant's file opens with one line, "Demo, sample data"
 * (owner ruling 24u); every CSV we make comes through here.
 */
export function toCsv(rows: readonly (readonly Cell[])[]): string {
  const mark = demoMark();
  const all = mark === null ? rows : [[mark], ...rows];
  const lines = all.map((r) => r.map(cellText).join(","));
  return BOM + lines.join("\r\n") + "\r\n";
}

/** U+FEFF, written as an escape so the source stays plain. */
const BOM = String.fromCharCode(0xfeff);
