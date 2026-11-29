import { formatDate } from "../i18n/format";

/** A small stable hash: the same text gives the same number. */
export function hash(text: string): number {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) {
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * A fictional full number for a masked one: each hidden character
 * becomes a digit from the seed; what the mask shows stays as it is.
 * (Never a real number: the demo's masks all start "DEMO" or "784"
 * and the digits come from the seed.)
 */
export function fictionalNumber(masked: string, seed: string): string {
  let n = hash(seed);
  return masked.replace(/[*•]/g, () => {
    n = (n * 1103515245 + 12345) >>> 0;
    return String((n >>> 8) % 10);
  });
}

export const longDate = (iso: string): string => formatDate(iso, "en");

/** The date `years` before an ISO date (the 29th of February moves to
 * the 28th). */
export function yearsBefore(iso: string, years: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const day = m === 2 && d === 29 ? 28 : d ?? 1;
  const mm = String(m ?? 1).padStart(2, "0");
  return `${String((y ?? 2026) - years)}-${mm}-${String(day)
    .padStart(2, "0")}`;
}

/** A sample date of birth worked out from the staff number: the demo
 * holds none, so the page shows one that is plainly made up. */
export function birthDate(staffNumber: string): string {
  const n = Number(staffNumber.replace(/\D/g, "")) || 1;
  const y = 1978 + (n % 18);
  const m = String(1 + (n * 7) % 12).padStart(2, "0");
  const d = String(1 + (n * 11) % 28).padStart(2, "0");
  return longDate(`${String(y)}-${m}-${d}`);
}

/** Wrap text to lines of about `max` characters. */
export function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    if (line !== "" && line.length + 1 + w.length > max) {
      out.push(line);
      line = w;
    } else line = line === "" ? w : `${line} ${w}`;
  }
  return line === "" ? out : [...out, line];
}
