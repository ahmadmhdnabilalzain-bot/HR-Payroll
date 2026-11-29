/**
 * Money inside running text, masked while amounts are hidden. Pure and
 * import-free, so the screens, the PDF engine and the exports share it.
 *
 * This is the FALLBACK. Where a figure has a type (an amount in fils, a
 * column marked `money`, a document field) it is masked by that type and
 * never reaches this file. Text has no type, so here the rule fails
 * closed: any number of three digits or more, any figure with a decimal
 * part or a thousands separator, in any script (Latin, Arabic-Indic,
 * Persian digits; comma, Arabic comma, space, no-break and narrow
 * no-break space), and anything beside a currency word is masked. A
 * short list of plain non-pay shapes is left alone: a unit follows it
 * (days, hours, %), it is part of a code or a date, or it is a year
 * beside a month name. Short whole numbers in a sentence ("raise by 50")
 * are not recognised; that is the known limit of reading text.
 */

/** What an amount reads as while amounts are hidden (as <Money/>). */
export const MONEY_MASK = "AED ••••••";

const D = "\\p{Nd}";
const CUR = "(?:AED|\\u062f\\.\\u0625|\\u062f\\u0631\\u0647\\u0645)";
const GAP = "[\\s\\u00a0\\u202f]*";
const SIGN = "[+\\u2212-]?";
/** Digits as one figure: grouped (1,250 or 1 250) or plain, then a
 * decimal part (point or Arabic decimal separator). */
const NUM = `(?:${D}{1,3}(?:[,\\u066c \\u00a0\\u202f]${D}{3}(?!${D}))+|` +
  `${D}+)(?:[.\\u066b]${D}+)?`;

/** Global, so one compiled pattern serves every call (`replace` starts
 * a global pattern at its beginning each time). */
const SCAN = new RegExp(
  `${SIGN}${CUR}${GAP}${SIGN}${NUM}|${NUM}${GAP}${CUR}|${NUM}`, "gu");
const HAS_CUR = new RegExp(CUR, "u");

const MONTHS = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)" +
  "[a-z]*\\.?|\\u064a\\u0646\\u0627\\u064a\\u0631|\\u0641\\u0628\\u0631" +
  "\\u0627\\u064a\\u0631|\\u0645\\u0627\\u0631\\u0633|\\u0623\\u0628\\u0631" +
  "\\u064a\\u0644|\\u0645\\u0627\\u064a\\u0648|\\u064a\\u0648\\u0646\\u064a" +
  "\\u0648|\\u064a\\u0648\\u0644\\u064a\\u0648|\\u0623\\u063a\\u0633\\u0637" +
  "\\u0633|\\u0633\\u0628\\u062a\\u0645\\u0628\\u0631|\\u0623\\u0643\\u062a" +
  "\\u0648\\u0628\\u0631|\\u0646\\u0648\\u0641\\u0645\\u0628\\u0631|\\u062f" +
  "\\u064a\\u0633\\u0645\\u0628\\u0631";
const MONTH_BEFORE = new RegExp(`(?:${MONTHS})[\\s,]*(?:\\d{1,2}[\\s,]*)?$`,
  "iu");
const MONTH_AFTER = new RegExp(`^[\\s,]*(?:${MONTHS})`, "iu");

/** What can follow a figure that is not pay: a count of time or people. */
const UNIT = new RegExp(
  "^[ \\u00a0\\u202f]*(?:%|\\u066a|x\\b|out of|of 5|(?:days?|hours?|hrs?|" +
  "h|minutes?|mins?|months?|years?|yrs?|weeks?|stars?|people|persons?|" +
  "employees?|staff|items?|rows?|records?|requests?|cases?|checks?|" +
  "points?|pts)(?![\\p{L}])|\\u064a\\u0648\\u0645|\\u0623\\u064a\\u0627" +
  "\\u0645|\\u0633\\u0627\\u0639|\\u0634\\u0647\\u0631|\\u0623\\u0634\\u0647" +
  "\\u0631|\\u0633\\u0646|\\u0645\\u0648\\u0638\\u0641)", "iu");

const isYear = (digits: string): boolean => /^(?:19|20)\d\d$/.test(digits);

/** Arabic-Indic and Persian digits as 0-9, so lengths and years read. */
function asciiDigits(t: string): string {
  return t.replace(/[٠-٩]/g, (c) =>
    String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) =>
    String(c.charCodeAt(0) - 0x06f0));
}

/** Is this match, in this text, a pay figure? */
function isPay(tok: string, at: number, whole: string): boolean {
  if (HAS_CUR.test(tok)) return true;
  const num = asciiDigits(tok);
  const grouped = /\d[,\u066c \u00a0\u202f]\d/.test(num);
  const frac = /[.\u066b]\d/.test(num);
  const digits = num.replace(/\D/g, "");
  const plain = !grouped && !frac;
  const before = whole.slice(0, at);
  const after = whole.slice(at + tok.length);
  // A word, code, path or time glued to the front: not a figure.
  if (/[\p{L}_#/:]$/u.test(before)) return false;
  // "-" inside a code or a range ("INV-1050"), not a minus sign.
  if (plain && /[\p{L}\p{Nd}]-$/u.test(before)) return false;
  // More dotted or dashed parts follow: a date, a time, a version.
  if (/^\.\p{Nd}/u.test(after)) return false;
  if (plain && /^[-/:]\p{Nd}/u.test(after)) return false;
  if (UNIT.test(after)) return false;
  if (!plain) return true;
  if (digits.length < 3 || digits.length > 9) return false;
  if (isYear(digits) && (MONTH_BEFORE.test(before) ||
    MONTH_AFTER.test(after))) return false;
  // "2110 Salaries payable": a code and its label, at the line start.
  return !(digits.length === 4 && /(?:^|\n)$/.test(before) &&
    /^ [A-Z][a-z]/.test(after));
}

/** Every money amount in a piece of text, as the mask. */
export function maskMoney(text: string): string {
  return text.replace(SCAN, (tok, at: number) =>
    isPay(tok, at, text) ? MONEY_MASK : tok);
}
