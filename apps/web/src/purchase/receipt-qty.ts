import type { Milli } from "./model";

/** The most a quantity may be: a billion units, in thousandths. */
export const MAX_QTY: Milli = 1_000_000_000_000;

/** A whole, non-negative, safe number of thousandths. */
export const isQty = (n: unknown): n is Milli => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_QTY;

const ARABIC = "٠١٢٣٤٥٦٧٨٩";

/**
 * Typed quantity to thousandths: "2", "2.5", "0.125". At most three
 * decimals; Arabic-Indic digits and a comma as the point are read too.
 * "" reads as 0. Anything else is null.
 */
export function qtyOf(text: string): Milli | null {
  const t = text.trim().replace(/[٠-٩]/g, (d) =>
    String(ARABIC.indexOf(d))).replace(/[,٫]/, ".");
  if (t === "") return 0;
  const m = /^(\d{1,9})(?:\.(\d{0,3}))?$/.exec(t);
  if (m === null) return null;
  const n = Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
  return isQty(n) ? n : null;
}

/** Thousandths as plain text: 2500 is "2.5", 3000 is "3". */
export function qtyText(n: Milli): string {
  const whole = Math.trunc(n / 1000);
  const part = String(n % 1000).padStart(3, "0").replace(/0+$/, "");
  return part === "" ? String(whole) : `${whole}.${part}`;
}
