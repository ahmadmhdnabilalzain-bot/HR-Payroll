import type { Milli } from "./model";

/**
 * Small pure helpers of the order and settings screens: quantities in
 * thousandths, percentages in basis points, and the plain text an
 * input starts from. No clock, no store.
 */

/** "2.5" for 2500, "3" for 3000, "0.125" for 125. */
export function qtyText(m: Milli): string {
  const whole = Math.trunc(m / 1000);
  const frac = String(m % 1000).padStart(3, "0").replace(/0+$/, "");
  return frac === "" ? String(whole) : `${whole}.${frac}`;
}

/** A quantity a person typed, in thousandths; null when it is not one
 * (more than three decimals, a sign, letters, or nothing). */
export function tryQty(text: string): Milli | null {
  const t = text.trim().replace(/,/g, "");
  const m = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(t);
  if (m === null) return null;
  return Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
}

/** "2.00" for 200 basis points. */
export const pctText = (bp: number): string =>
  `${Math.trunc(bp / 100)}.${String(bp % 100).padStart(2, "0")}`;

/** A percentage a person typed (two decimals at most), in basis
 * points; null when it is not one. */
export function tryPct(text: string): number | null {
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

/** A whole number of days a person typed; null when it is not one. */
export function tryDays(text: string): number | null {
  const t = text.trim();
  return /^\d{1,3}$/.test(t) ? Number(t) : null;
}
