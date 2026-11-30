import { fils, formatAed, LTR_ISOLATE } from "@payroll/engine";
import type { Locale } from "./views";

/** The typographic minus (U+2212), as on web. */
export const MINUS = "−";

const FILS_TEXT = /^-?\d+$/;

/** "AED ••••": what Hide amounts shows in place of a figure. */
export const MASKED = "AED ••••";

/** Fils (decimal string) as "AED 933,730.94"; Arabic in LTR isolates. */
export function formatFilsText(
  value: string,
  locale: Locale,
  opts?: { plus?: boolean },
): string {
  if (!FILS_TEXT.test(value)) {
    throw new RangeError(`formatFilsText: not whole fils: "${value}"`);
  }
  const f = fils(BigInt(value));
  const text = formatAed(f);
  const neg = text.startsWith("-");
  const sign = neg ? MINUS : opts?.plus === true && f > 0n ? "+" : "";
  const body = neg ? text.slice(1) : text;
  const [open, close] = LTR_ISOLATE[locale];
  return `${open}${sign}${body}${close}`;
}

/** The masked amount, wrapped like a real one so layout is stable. */
export function maskAmount(locale: Locale = "en"): string {
  const [open, close] = LTR_ISOLATE[locale];
  return `${open}${MASKED}${close}`;
}

/** Shows or masks an amount according to the Hide amounts setting. */
export function showAmount(
  value: string,
  locale: Locale,
  hide: boolean,
): string {
  return hide ? maskAmount(locale) : formatFilsText(value, locale);
}
