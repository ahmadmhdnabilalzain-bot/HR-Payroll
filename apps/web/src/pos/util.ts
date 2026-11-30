import { parseAmountInput } from "../i18n/amount-input";
import type { Fils } from "./model";
import { isFils } from "./model";

/** An amount a person typed, in whole fils; null when it is not one. */
export function tryAmt(text: string): Fils | null {
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

/** Fils as the plain text an input starts with: "1250.50". */
export const plainAmt = (n: Fils): string =>
  `${Math.trunc(n / 100)}.${String(n % 100).padStart(2, "0")}`;

/** A whole percent typed, 0 to 100; null when it is not one. */
export function tryPct(text: string): number | null {
  const t = text.trim();
  if (t === "") return 0;
  if (!/^\d{1,3}$/.test(t)) return null;
  const n = Number(t);
  return n <= 100 ? n : null;
}

/** A barcode in groups of four, so it never reads as an amount. */
export const fmtBarcode = (code: string): string =>
  code.replace(/(\d{4})(?=\d)/g, "$1 ");
