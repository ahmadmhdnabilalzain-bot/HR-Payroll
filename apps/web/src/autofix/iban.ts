import type { Fix } from "./types";

/** A UAE IBAN once cleaned: AE, then 21 digits (23 characters). */
export const IBAN_SHAPE = /^AE\d{21}$/;

/** Spaces, hyphens and dots out, capitals in: the form the check reads. */
export const cleanIban = (raw: string): string =>
  raw.replace(/[\s.‐-―-]+/g, "").toUpperCase();

/** Groups of four, as printed on a bank letter. */
export const groupIban = (clean: string): string =>
  clean.replace(/(.{4})/g, "$1 ").trim();

/** Look-alike letters people type for digits, in the digit part only. */
const DIGITISE: Record<string, string> = { O: "0", I: "1", L: "1" };

/**
 * A "Fix to ..." proposal for an IBAN that does not fit the shape: it
 * only ever repairs formatting that cannot change which account is
 * meant (separators, case, a missing AE, a letter O typed for zero).
 * It never guesses a digit. Returns null when the text is already the
 * shape (nothing to fix here) or no formatting repair makes it so; the
 * account's own check still runs on whatever is finally saved.
 */
export function suggestIban(raw: string): Fix | null {
  const typed = cleanIban(raw);
  if (typed === "" || IBAN_SHAPE.test(typed)) return null;
  const steps: string[] = [];
  if (/[\s.‐-―-]/.test(raw)) steps.push("removed separators");
  if (raw !== raw.toUpperCase()) steps.push("used capitals");
  let s = typed;
  if (/^\d{21}$/.test(s)) {
    s = `AE${s}`;
    steps.push("added the AE country code");
  }
  if (s.startsWith("AE")) {
    const digits = s.slice(2).replace(/[OIL]/g, (c) => DIGITISE[c] ?? c);
    if (digits !== s.slice(2)) {
      steps.push("read the letter O as zero");
      s = `AE${digits}`;
    }
  }
  if (!IBAN_SHAPE.test(s) || s === typed && steps.length === 0) return null;
  const text = groupIban(s);
  return { label: `Fix to ${text}`, text,
    why: `${steps.join(", ")}.`.replace(/^./, (c) => c.toUpperCase()) };
}
