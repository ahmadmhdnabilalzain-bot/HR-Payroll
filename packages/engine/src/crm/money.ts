/**
 * Integer money maths for the CRM engine. Amounts are whole fils; products
 * run in bigint and come back as safe integers or throw RangeError.
 */

/** Converts a bigint back to a number, throwing if it is not safe. */
export function toSafe(n: bigint): number {
  if (
    n > BigInt(Number.MAX_SAFE_INTEGER) ||
    n < BigInt(Number.MIN_SAFE_INTEGER)
  ) {
    throw new RangeError("crm: amount exceeds the safe integer range");
  }
  return Number(n);
}

/** Requires a safe integer; returns it as a bigint. */
export function big(n: number, what = "value"): bigint {
  if (!Number.isSafeInteger(n)) {
    throw new RangeError(`crm: ${what} must be a safe integer`);
  }
  return BigInt(n);
}

/** num / den rounded half up (halves away from zero), den > 0. */
export function divRound(num: bigint, den: bigint): bigint {
  if (den <= 0n) throw new RangeError("crm: divisor must be positive");
  const neg = num < 0n;
  const a = neg ? -num : num;
  const q = (2n * a + den) / (2n * den);
  return neg ? -q : q;
}

/** round-half-up(a * b / den) over safe integers, as a safe integer. */
export function mulDiv(a: number, b: number, den: number): number {
  return toSafe(divRound(big(a) * big(b), big(den)));
}

/** part / whole in basis points, round half up; null for no whole. */
export function percentBp(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return mulDiv(part, 10000, whole);
}
