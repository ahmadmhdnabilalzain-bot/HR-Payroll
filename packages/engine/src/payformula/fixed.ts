import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";

/**
 * Fixed-point numbers for the formula language: a bigint holding the
 * value times 10^9. Money enters as fils (so 1 fils is 10^7) and a
 * count enters as a whole number. Every multiplication and division
 * goes through mulDiv with an explicit rounding mode, so there is no
 * float anywhere. The scale is an engine convention, not a rule.
 */
export const SCALE = 1_000_000_000n;
export const FILS_SCALE = SCALE / 100n;

export const fromFils = (v: Fils): bigint => v * FILS_SCALE;
export const fromCount = (n: bigint | number): bigint => BigInt(n) * SCALE;
/** A quantity in hundredths as a value. */
export const fromHundredths = (q: bigint): bigint => q * (SCALE / 100n);

/** Value to fils, half up (the half goes away from zero). */
export function toFils(value: bigint): Fils {
  return mulDiv(fils(value), 1n, FILS_SCALE, "HALF_UP");
}

export function mulFixed(a: bigint, b: bigint): bigint {
  return mulDiv(fils(a), b, SCALE, "HALF_UP");
}

/** a / b; a zero divisor gives zero (set by the rule pack). */
export function divFixed(a: bigint, b: bigint, zero: bigint): bigint {
  if (b === 0n) return zero;
  const [n, d] = b < 0n ? [-a, -b] : [a, b];
  return mulDiv(fils(n), SCALE, d, "HALF_UP");
}

/** Round to a whole number of hundredths (two decimals), half up. */
export function round2(value: bigint): bigint {
  return mulDiv(fils(value), 1n, SCALE / 100n, "HALF_UP") * (SCALE / 100n);
}

/** Digits "12.5" as a value; refuses more than nine decimals. */
export function parseNumber(text: string): bigint {
  const [whole = "0", frac = ""] = text.split(".");
  if (frac.length > 9) {
    throw new EngineError("FORMULA_NUMBER_PRECISION",
      "formula number has too many decimals", { text });
  }
  return BigInt(whole) * SCALE + BigInt(frac.padEnd(9, "0"));
}
