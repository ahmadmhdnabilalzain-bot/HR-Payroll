/** Amounts as the documents print them, kept exact: fils, never floats. */

/** "1,234.50", "1234.5", "1 234.50" to fils; null when not an amount. */
export function parseFils(text: string): bigint | null {
  const t = text.replace(/AED/gi, "").replace(/[\s, ]/g, "");
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  return BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0") || "0");
}

/** Fils as "1,234.50". */
export function showFils(f: bigint): string {
  const neg = f < 0n;
  const a = neg ? -f : f;
  const whole = (a / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",");
  return `${neg ? "-" : ""}${whole}.${(a % 100n).toString().padStart(2,
    "0")}`;
}

/** 5 percent of an amount, rounded half up. */
export const fivePercent = (net: bigint): bigint => (net * 5n + 50n) / 100n;

/** A figure that looks like money in running text (two decimals). */
export const MONEY_TEXT = /^\d{1,3}(?:,\d{3})*\.\d{2}$|^\d+\.\d{2}$/;
