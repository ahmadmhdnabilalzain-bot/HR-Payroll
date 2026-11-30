import { LTR_ISOLATE } from "@payroll/engine";
import { MINUS } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { Ccy } from "./types";

/**
 * One amount in any currency as text: "USD 3,800.00", "−SAR 1,200.50".
 * Two decimals for every currency shown; the minus is U+2212. Arabic
 * wraps it in left-to-right isolates, as formatMoney does. Screens use
 * <ForeignMoney/>, which masks; this is for text that is masked by the
 * caller (an export, a title) and for tests.
 */
export function formatMinor(minor: bigint, ccy: Ccy, lang: Lang,
  opts?: { plus?: boolean }): string {
  const neg = minor < 0n;
  const a = neg ? -minor : minor;
  const whole = (a / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (a % 100n).toString().padStart(2, "0");
  const sign = neg ? MINUS : opts?.plus === true && minor > 0n ? "+" : "";
  const [open, close] = LTR_ISOLATE[lang];
  return `${open}${sign}${ccy} ${whole}.${frac}${close}`;
}
