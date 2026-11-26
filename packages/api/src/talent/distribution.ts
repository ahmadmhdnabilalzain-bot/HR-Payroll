import type { ScaleLevel } from "@payroll/contract";

/** One count per scale value, in scale order; nulls ignored. Pure. */
export function ratingDistribution(scale: ScaleLevel[],
  ratings: (number | null)[]): { value: number; count: number }[] {
  return scale.map((l) => ({ value: l.value,
    count: ratings.filter((r) => r === l.value).length }));
}

/**
 * The mean with one decimal, rounded half up, in integer arithmetic:
 * `[3, 4, 4]` gives "3.7"; empty gives null.
 */
export function meanOneDecimal(values: number[]): string | null {
  if (values.length === 0) return null;
  const n = BigInt(values.length);
  const sum = values.reduce((a, b) => a + BigInt(b), 0n);
  const sign = sum < 0n ? -1n : 1n;
  const abs = sum * sign;
  const tenths = (abs * 20n + n) / (2n * n);
  const v = tenths * sign;
  const neg = v < 0n ? "-" : "";
  const a = v < 0n ? -v : v;
  return `${neg}${a / 10n}.${a % 10n}`;
}
