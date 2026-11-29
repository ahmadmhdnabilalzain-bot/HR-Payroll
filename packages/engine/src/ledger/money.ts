import { EngineError } from "../errors";
import type { RoundingMode } from "../money";

/**
 * LedgerMoney: a signed amount in fils for the ledger (spec 3.3). The
 * range is symmetric, plus or minus 2^63 - 1, so negation never
 * overflows. Every operation checks the range and throws
 * `LEDGER_OVERFLOW` rather than wrap. `Fils` (non-negative, pay and
 * claims) is a separate type and is left alone.
 */
export type LedgerFils = bigint & { readonly __brand: "LedgerFils" };

/** 2^63 - 1 fils: 92,233,720,368,547,758.07 AED. */
export const LEDGER_MAX_FILS = 9_223_372_036_854_775_807n;
export const LEDGER_MIN_FILS = -LEDGER_MAX_FILS;

export function ledgerFils(value: bigint): LedgerFils {
  if (value > LEDGER_MAX_FILS || value < LEDGER_MIN_FILS) {
    throw new EngineError("LEDGER_OVERFLOW",
      "Amount is outside the signed 64-bit fils range");
  }
  return value as LedgerFils;
}

export const LEDGER_ZERO = 0n as LedgerFils;

export const ledgerAdd = (a: LedgerFils, b: LedgerFils): LedgerFils =>
  ledgerFils(a + b);

export const ledgerSub = (a: LedgerFils, b: LedgerFils): LedgerFils =>
  ledgerFils(a - b);

export const ledgerNeg = (a: LedgerFils): LedgerFils => ledgerFils(-a);

export const ledgerAbs = (a: LedgerFils): LedgerFils =>
  a < 0n ? ledgerNeg(a) : a;

/** The sum of a list, checked at every step. Empty: zero. */
export function ledgerSum(list: readonly LedgerFils[]): LedgerFils {
  let total = LEDGER_ZERO;
  for (const v of list) total = ledgerAdd(total, v);
  return total;
}

/** True when the magnitude quotient must grow by one. */
function bumps(mode: RoundingMode, quotient: bigint, rem: bigint,
  den: bigint): boolean {
  if (rem === 0n || mode === "DOWN") return false;
  if (mode === "UP") return true;
  const twice = rem * 2n;
  if (twice !== den) return twice > den;
  return mode === "HALF_UP" || quotient % 2n === 1n;
}

/**
 * `amount * num / den`, rounded to a whole fil in the given mode. The
 * rounding is on the magnitude, so a negative amount rounds the same
 * way as its positive twin and `x` and `-x` always give results that
 * are each other's negation. The product is exact (bigint); only the
 * result is range-checked.
 */
export function ledgerMulDiv(amount: LedgerFils, num: bigint, den: bigint,
  mode: RoundingMode): LedgerFils {
  if (den <= 0n) {
    throw new EngineError("DIVIDE_BY_ZERO", "Denominator must be positive");
  }
  const product = amount * num;
  const neg = product < 0n;
  const abs = neg ? -product : product;
  const quotient = abs / den;
  const magnitude = bumps(mode, quotient, abs % den, den)
    ? quotient + 1n : quotient;
  return ledgerFils(neg ? -magnitude : magnitude);
}

/**
 * Splits `total` over `weights` (non-negative integers, at least one
 * above zero) so the parts sum to `total` exactly. Each part is the
 * floor of its share of the magnitude; the leftover fils go one each
 * to the largest remainders (ties to the earlier index). A negative
 * total splits as its positive twin, then each part is negated.
 */
export function ledgerSplit(total: LedgerFils, weights: readonly bigint[])
  : LedgerFils[] {
  const sum = weights.reduce((a, w) => a + w, 0n);
  if (weights.length === 0 || sum <= 0n || weights.some((w) => w < 0n)) {
    throw new EngineError("INVALID_WEIGHTS",
      "Weights must be non-negative with a positive sum");
  }
  const neg = total < 0n;
  const abs = neg ? -total : total;
  const parts = weights.map((w) => (abs * w) / sum);
  const rems = weights.map((w, i) => ({ i, r: (abs * w) % sum }));
  let left = abs - parts.reduce((a, p) => a + p, 0n);
  rems.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  for (const { i } of rems) {
    if (left === 0n) break;
    parts[i] = parts[i]! + 1n;
    left -= 1n;
  }
  return parts.map((p) => ledgerFils(neg ? -p : p));
}

/**
 * `^-?\d{1,17}\.\d{2}$` with no leading zero and no `-0.00`: one
 * spelling per value, so the string can be hashed and compared.
 */
const WIRE = /^(-?)(0|[1-9]\d{0,16})\.(\d{2})$/;

/** The wire string ("-1234.50") to fils. Strict: one spelling each. */
export function parseLedgerMoney(text: string): LedgerFils {
  const m = WIRE.exec(text);
  if (m === null) {
    throw new EngineError("INVALID_AMOUNT",
      "Not a valid ledger amount", { value: text });
  }
  const magnitude = BigInt(m[2]!) * 100n + BigInt(m[3]!);
  if (m[1] === "-" && magnitude === 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "Negative zero is not a ledger amount", { value: text });
  }
  return ledgerFils(m[1] === "-" ? -magnitude : magnitude);
}

/** Fils to the wire string; the inverse of `parseLedgerMoney`. */
export function formatLedgerMoney(f: LedgerFils): string {
  const neg = f < 0n;
  const abs = neg ? -f : f;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${neg ? "-" : ""}${abs / 100n}.${frac}`;
}
