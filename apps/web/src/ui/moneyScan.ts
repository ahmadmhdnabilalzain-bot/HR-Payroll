/**
 * Finds money that reads as a figure in a piece of text (a leak while
 * amounts are hidden). Pure and import-free so the unit and e2e route
 * scans share it with the masker. <Money/> and maskMoney() write
 * "AED ••••••", which is not a match: only digits after AED count.
 */
const AR = "\\u0660-\\u0669\\u06f0-\\u06f9";
const D = `[\\d${AR}]`;

/** A count of share units ("1,550 units"): plainly not an amount. */
const UNITS = `(?![,\\u066c]${D}|[ \\t]units?(?![a-z]))`;

/**
 * An energy reading, not money: the unit follows the figure directly
 * ("1234 kWh", "1234 ك.و.س"), with an optional decimal part that belongs
 * to the figure. The unit is a whole word, so "kWhx" is still a figure.
 */
const KWH = `(?!(?:[.\\u066b]${D}+)?[ \\t\\u00a0\\u202f]*` +
  `(?:[kK][wW][hH]|\\u0643\\.\\u0648\\.\\u0633)(?![\\w\\u0600-\\u06ff]))`;

const RULES: readonly [string, RegExp][] = [
  ["aed", new RegExp(`(?:AED|\\u062f\\.\\u0625|\\u062f\\u0631\\u0647\\u0645)` +
    `[\\s\\u00a0\\u202f]*[+\\u2212-]?${D}`, "g")],
  // Not a figure that only sits before a mask: the masker writes "AED
  // ••••••" for any long number (a plate "9 AED ••••••", a phone
  // "+971 AED ••••••"), and the digits before it are the text's
  // own, not an amount. A real "5,000 AED" has no mask after it.
  ["amount-aed-after", new RegExp(`(?<![\\w.,]|${D} )${D}[\\d,.${AR}]*` +
    `[ \\u00a0\\u202f]*(?:AED|\\u062f\\.\\u0625)(?![ \\u00a0\\u202f]*\u2022)`,
  "g")],
  ["thousands", new RegExp(`(?<![\\d.,])${D}{1,3}(?:[,\\u066c]${D}{3})+` +
    `(?:[.\\u066b]${D}+)?${UNITS}${KWH}`, "g")],
  // Not a rating ("4.50 out of 5") or a multiplier ("1.25x").
  ["decimal-2", new RegExp(`(?<![\\d.,])${D}{3,}\\.${D}{2}` +
    `(?![\\d%.]|x\\b|\\s*(?:out of|of 5|stars?|days?|hours?|h\\b)|` +
    `\\s+of\\s+${D}+(?:\\.${D}+)?\\s*h\\b)`, "g")],
  // Not part of a grouped code (IBAN, card, reference: "9990 0000"),
  // nor a ledger code ("2110 Salaries payable").
  ["bare-1000", new RegExp("(?<![\\w.,#/:*-]|\u2022 |ending |" +
    `[\\da-f]{4}[ \\t]|${D} )${D}{4,}` +
    // Nor a count of hours, minutes or days ("1026 h"): plainly time.
    `(?![\\w.,:/-]|%|[ \\t][\\da-f]{4}\\b|[ \\t][A-Z][a-z]|` +
    `[ \\t](?:h|hrs?|hours?|minutes?|mins?|days?|units?)\\b)${KWH}`, "g")],
];

/**
 * Fixed wording that carries a number which is plainly not an amount of
 * money, one phrase each, with the reason. Matched whole and blanked
 * before the rules run, so nothing broader is let through.
 */
const NOT_MONEY: readonly RegExp[] = [
  // #/crm/templates: the bank products template's fixed salary-band
  // labels (setup choices), not one person's pay.
  /Under AED 10,000|AED 10,000 to 25,000|Over AED 25,000/g,
  /أقل من 10,000 درهم|من 10,000 إلى 25,000 درهم|أكثر من 25,000 درهم/g,
  // #/dayrules: the worked example gives a time window in minutes of
  // the day ("1020 to 1140").
  /Overtime window \d{3,4} to \d{3,4}/g,
  // #/reports/feed: the row limits of the feed help text and address.
  /at most \d+ rows/g, /\blimit=\d+/g,
  // #/insights/import: the size limit of a file, in characters.
  /over 1,000,000 characters/g,
  // #/dayrules: the worked example counts minutes and basis points.
  /\d+ min at \d+ basis points|total: \d+ basis-point minutes/g,
  // #/desk/cashflow: the hint on how to type an amount, with an example
  // that is not data.
  /such as 250000 or 250000\.50|مثل 250000 أو 250000\.50/g,
  // #/insights/alerts: the example rule, and the saved rule made from it,
  // are on social reach (a count of people), not money.
  /Example: social reach below 8,000|Social reach is below 8,000/g,
  /مثال: الوصول الاجتماعي أقل من 8,000/g,
  // #/intel/pension: an open question names the law's AED 20,000
  // threshold. It is a statutory limit, not a figure of ours.
  /the AED 20,000 threshold/g, /وحد 20,000 درهم/g,
];

/** A bare four-digit number that is plainly a year. */
const YEAR = /^(?:19|20)\d\d$/;

/** The unmasked figures in `text`, as [rule, match] pairs. */
export function findMoney(raw: string): [string, string][] {
  const text = NOT_MONEY.reduce((t, re) => t.replace(re, " "), raw);
  const out: [string, string][] = [];
  for (const [rule, re] of RULES) {
    for (const m of text.matchAll(re)) {
      if (rule === "bare-1000" && YEAR.test(m[0])) continue;
      out.push([rule, m[0]]);
    }
  }
  return out;
}
