import { asciiDigits } from "../normalise";

/**
 * Amounts on a receipt, as integer fils: no floats anywhere. A figure
 * is read by its shape: the last "." or "," followed by one or two
 * digits is the decimal part; a "." or "," followed by exactly three
 * digits is a thousands group. So "1,234.50", "1.234,50", "1234.5",
 * "12,50" and "٣٫٥٠" all read, and "12.345" reads as 12,345.
 */
const SHAPE = /^(\d{1,3}(?:[.,]\d{3})+|\d+)$/;

/** Fils for an amount text, or null when it is not an amount. */
export function amountToFils(raw: string): bigint | null {
  const t = asciiDigits(raw).replace(/\s/g, "");
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const m = /^(.*\d)[.,](\d{1,2})$/.exec(t);
  const whole = (m === null ? t : m[1] ?? "").replace(/[.,]$/, "");
  const frac = (m?.[2] ?? "").padEnd(2, "0");
  if (!SHAPE.test(whole)) return null;
  const digits = whole.replace(/[.,]/g, "");
  if (digits.length > 9) return null;
  return BigInt(digits) * 100n + BigInt(frac === "" ? "0" : frac);
}

export interface AmountAt { text: string; fils: bigint; index: number }

const CANDIDATE = /\d[\d.,]*\d|\d/g;

/** Every amount in a line, left to right, leaving out percentages and
 * long reference numbers (a TRN is 15 digits). */
export function amountsIn(line: string): AmountAt[] {
  const out: AmountAt[] = [];
  const folded = asciiDigits(line);
  for (const m of folded.matchAll(CANDIDATE)) {
    const text = m[0];
    const after = folded.slice(m.index + m[0].length).trimStart();
    if (/^[%٪]/.test(after)) continue;
    const fils = amountToFils(text);
    if (fils !== null && !/^\d{10,}$/.test(text)) {
      out.push({ text, fils, index: m.index });
    }
  }
  return out;
}

/** Fils as "1,234.50", for fields the person edits. */
export function showFils(f: bigint): string {
  const whole = (f / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",");
  return `${whole}.${(f % 100n).toString().padStart(2, "0")}`;
}
