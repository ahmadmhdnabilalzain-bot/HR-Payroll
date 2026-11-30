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


