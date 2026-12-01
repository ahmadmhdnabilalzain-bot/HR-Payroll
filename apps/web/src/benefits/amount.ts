import { fils, parseAed, type Fils } from "@payroll/engine";

/**
 * The only place a stored amount becomes a Fils for the screen. Every
 * figure is then drawn by <Money>, which masks it when amounts are
 * hidden. Storage stays whole fils; nothing here rounds.
 */
export const filsOf = (n: number): Fils => fils(BigInt(n));

/** Typed AED text to whole fils. "" is no value (0); null when the text
 * is not an amount. */
export function parseAmount(text: string): number | null {
  const t = text.trim();
  if (t === "") return 0;
  try {
    return Number(parseAed(t));
  } catch {
    return null;
  }
}

/** A stored fils count as the text a value box shows. This is form
 * input text only; a figure on screen goes through <Money>. */
export function aedInput(n: number): string {
  if (n === 0) return "";
  const whole = Math.floor(n / 100);
  const frac = n % 100;
  return frac === 0 ? String(whole)
    : `${whole}.${String(frac).padStart(2, "0")}`;
}
