import type { NcCode } from "./types";

/**
 * The guard on every message body: no salary figure reaches a phone or
 * a chat tool. It rejects a money-like token in the text (digits with a
 * thousands separator, a decimal part, a run of five or more digits, a
 * currency word) and an amount parameter, by name or by value. Arabic
 * digits and separators are read as Latin ones first.
 */
const ARABIC_DIGITS = /[٠-٩۰-۹]/g;

const SEPARATED = /\d{1,3}(?:[,٬.]\d{3})+/;
const DECIMAL = /\d[.,٫]\d{2}(?!\d)/;
const LONG = /\d{5,}/;
const CURRENCY = /\b(?:AED|USD|EUR|GBP|SAR|INR|PKR|Dhs?|Dirhams?|fils)\b/i;
const CURRENCY_AR = /درهم|دراهم|فلس|فلوس|د\.إ/;
const AMOUNT_WORD = /\bamounts?\b/i;

/** Parameter names that would carry an amount: refused by name. */
export const NC_AMOUNT_PARAMS: readonly string[] = ["amount", "amounts",
  "salary", "net", "gross", "basic", "total", "fils", "sum", "balance",
  "wage", "pay"];

const latin = (t: string): string => t.replace(ARABIC_DIGITS,
  (d) => String(d.charCodeAt(0) & 0x0f));

/** True when the text holds a money-like token. */
export function hasMoneyToken(text: string): boolean {
  const t = latin(text);
  return SEPARATED.test(t) || DECIMAL.test(t) || LONG.test(t) ||
    CURRENCY.test(t) || CURRENCY_AR.test(t) || AMOUNT_WORD.test(t);
}

/** Null when the body and its parameters are free of amounts, else the
 * code. A parameter whose value is a money-like token is refused too. */
export function bodyWhy(text: string, params: Readonly<Record<string,
  string>>): NcCode | null {
  for (const k of Object.keys(params)) {
    if (NC_AMOUNT_PARAMS.includes(k.toLowerCase())) return "NC_BODY_AMOUNT";
    const v = params[k];
    if (v !== undefined && hasMoneyToken(v)) return "NC_BODY_AMOUNT";
  }
  return hasMoneyToken(text) ? "NC_BODY_AMOUNT" : null;
}
