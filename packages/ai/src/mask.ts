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

/** What can follow a figure that is not pay: a count of time or people.
 * Whole words only: "monthly" and "شهرياً" (monthly) are pay, "month"
 * and "شهر" are a count. */
const UNIT = new RegExp(
  "^[ \\u00a0\\u202f]*(?:%|\\u066a|x\\b|out of|of 5|(?:days?|hours?|" +
  "hrs?|h|minutes?|mins?|months?|years?|yrs?|weeks?|stars?|people|" +
  "persons?|employees?|staff|items?|rows?|records?|requests?|cases?|" +
  "checks?|points?|pts)(?![\\p{L}])|(?:\\u064a\\u0648\\u0645|\\u0623" +
  "\\u064a\\u0627\\u0645|\\u0633\\u0627\\u0639\\u0629|\\u0633" +
  "\\u0627\\u0639\\u0627\\u062a|\\u0634\\u0647\\u0631|\\u0623" +
  "\\u0634\\u0647\\u0631|\\u0633\\u0646\\u0629|\\u0633\\u0646" +
  "\\u0648\\u0627\\u062a|\\u0645\\u0648\\u0638\\u0641|\\u0645" +
  "\\u0648\\u0638\\u0641\\u064a\\u0646)(?![\\p{L}]))", "iu");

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
  const before = whole.slice(0, at);
  const after = whole.slice(at + tok.length);
  if (UNIT.test(after) || /^\.\p{Nd}/u.test(after)) return false;
  // A grouped or decimal figure is pay wherever it stands ("Net:12,500.00",
  // "5,000/6,000", "USD5,000.00").
  if (grouped || frac) return true;
  return plainIsPay(digits, before, after);
}

/** A whole number with no separator: pay only if it reads like it. */
function plainIsPay(digits: string, before: string, after: string)
  : boolean {
  if (digits.length < 3 || digits.length > 9) return false;
  // Glued to a word or a ticket sign: a code ("RPT123", "#1050").
  if (/[\p{L}_#]$/u.test(before)) return false;
  // The visible end of a masked number ("•••• 3456", "AE** **** 0001",
  // "ending 3456": two mask marks and exactly four digits), a phone code
  // ("+971": one to three digits) and a count out of a total ("12 of 250",
  // "33 of 2021": a short number before "of"). Anything wider is pay.
  if (digits.length === 4 && /[*\u2022]{2}\s*$|\bending\s+$/i.test(before)) {
    return false;
  }
  if (digits.length <= 3 && /\+\s?$/.test(before)) return false;
  if (digits.length <= 4 && /(?<!\p{Nd})\p{Nd}{1,3}\s+of\s+$/iu.test(before)) {
    return false;
  }
  if (digits.length <= 3 && /^\/(?:19|20)\d\d(?!\d)/.test(after)) {
    return false;
  }
  if (digits.length <= 4 && /^-[*\u2022]/.test(after)) return false;
  if (/\d\s+\u0644\u0633\u0646\u0629\s+$/.test(before)) return false;
  // Inside a code with a hyphen ("INV-1050", "RPT-2026-1027-001"); a
  // range ("8000-12000") starts with a digit and is not one.
  const chunk = (/\S*$/.exec(before)?.[0] ?? "") + digits +
    (/^\S*/.exec(after)?.[0] ?? "");
  if (/-$/.test(before) && /^[(\["'\u2018\u201c]*\p{L}/u.test(chunk)) {
    return false;
  }
  // The tail of a time or a date ("12:30", "27/10/2026").
  if (digits.length <= 4 && /(?<!\p{Nd})\p{Nd}{1,2}[:/]$/u.test(before)) {
    return false;
  }
  // A law or resolution year ("340/2026"): a short number, a slash, a year.
  if (isYear(digits) && /(?<!\p{Nd})\p{Nd}{1,3}\/$/u.test(before)) {
    return false;
  }
  // The head of an ISO date or a date with slashes: a year, then short parts.
  if (isYear(digits) && (/^-\d{2}(?:-\d{2})?(?!\d)/.test(after) ||
    /^[/:]\d{1,2}(?!\d)/.test(after))) return false;
  // A year beside a month, or after a word that dates ("in 2026"). Not
  // after "to", "by" or "from": a raise reads that way.
  if (isYear(digits) && (MONTH_BEFORE.test(before) ||
    MONTH_AFTER.test(after) ||
    /\b(?:in|during|since|until|year)\s+$/i.test(before))) return false;
  // "2110 Salaries payable": a code and its label, at the line start.
  return !(digits.length === 4 && /(?:^|\n)$/.test(before) &&
    /^ [A-Z][a-z]/.test(after));
}

/**
 * Replace every money amount in a text by what `to(token)` returns.
 * `maskAmountsText` and `redact` share this one detection.
 */
export function replaceAmounts(text: string, to: (tok: string) => string)
  : string {
  return text.replace(SCAN, (tok, at: number) =>
    isPay(tok, at, text) ? to(tok) : tok);
}

/** Every money amount in a piece of text, as the mask. */
export function maskAmountsText(t: string): string {
  return replaceAmounts(t, () => MONEY_MASK);
}
