/** Foreign minor units as "1,250.50" (two decimals, grouped). */
export function groupMinor(minor: bigint): string {
  const neg = minor < 0n;
  const a = neg ? -minor : minor;
  const whole = (a / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",");
  return `${neg ? "-" : ""}${whole}.${(a % 100n).toString()
    .padStart(2, "0")}`;
}

/** Text for a foreign amount, in the working's own sentences. */
export const foreignText = (minor: bigint, cur: string): string =>
  `${cur} ${groupMinor(minor)}`;

/** What a person typed as foreign minor units; null when it is not an
 * amount (digits, an optional point and at most two decimals). */
export function parseMinor(t: string): bigint | null {
  const m = /^(\d{1,13})(?:\.(\d{1,2}))?$/.exec(t.trim().replace(/,/g, ""));
  return m === null ? null
    : BigInt(m[1] ?? "0") * 100n + BigInt((m[2] ?? "").padEnd(2, "0"));
}

/** Plain text of whole minor units for an input: "1250.50". */
export const plainMinor = (n: bigint): string =>
  `${n / 100n}.${(n % 100n).toString().padStart(2, "0")}`;
