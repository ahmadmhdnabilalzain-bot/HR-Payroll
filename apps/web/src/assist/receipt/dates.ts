import { asciiDigits, fold } from "../normalise";
import type { Found } from "./types";

/**
 * Dates on a receipt, as ISO text. Numeric dates are read day first (the
 * demo company's own habit); a date whose first part cannot be a month
 * is certain, one that could be either is marked a guess. Months in
 * English and Arabic words are certain. Calendar days are checked
 * without the machine's clock.
 */
const EN = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep",
  "oct", "nov", "dec"];
const AR = ["يناير", "فبراير", "مارس", "ابريل", "مايو", "يونيو", "يوليو",
  "اغسطس", "سبتمبر", "اكتوبر", "نوفمبر", "ديسمبر"];

const leap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) ||
  y % 400 === 0;
function validDay(y: number, m: number, d: number): boolean {
  const dim = [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][m - 1];
  return dim !== undefined && d >= 1 && d <= dim && y >= 2000;
}
const iso = (y: number, m: number, d: number): string =>
  `${String(y)}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

type Hit = Found<string>;

const make = (y: number, m: number, d: number, confidence: Hit["confidence"],
  basis: string): Hit | null => validDay(y, m, d)
  ? { value: iso(y, m, d), confidence, basis } : null;

/** The first date in the text, or null. */
export function findDate(text: string): Hit | null {
  const t = fold(asciiDigits(text));
  let m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(t);
  if (m !== null) {
    const h = make(+m[1]!, +m[2]!, +m[3]!, "found", "iso");
    if (h !== null) return h;
  }
  m = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/.exec(t);
  if (m !== null) {
    const a = +m[1]!, b = +m[2]!;
    const two = m[3]!.length === 2;
    const y = two ? 2000 + +m[3]! : +m[3]!;
    const h = b > 12 && a <= 12 ? make(y, a, b, "found", "month-first")
      : make(y, b, a, a > 12 ? "found" : "guessed",
        a > 12 ? "day-first" : "day-first-guess");
    if (h !== null) return two ? { ...h, confidence: "guessed",
      basis: "two-digit-year" } : h;
  }
  const named = /\b(\d{1,2})\s+([a-z]{3,9}|[ء-ي]{3,9})\s+(\d{4})\b/
    .exec(t);
  if (named !== null) {
    const word = named[2]!;
    const i = EN.findIndex((x) => word.startsWith(x));
    const j = AR.map(fold).indexOf(word);
    const mon = i >= 0 ? i + 1 : j >= 0 ? j + 1 : 0;
    if (mon > 0) return make(+named[3]!, mon, +named[1]!, "found",
      "month-name");
  }
  return null;
}
