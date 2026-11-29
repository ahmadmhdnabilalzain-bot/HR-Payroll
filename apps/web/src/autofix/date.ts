import type { Fix } from "./types";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
  "sep", "oct", "nov", "dec"];

const pad = (n: number): string => String(n).padStart(2, "0");

/** A real calendar day, written as year-month-day. */
export function isIsoDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (m === null) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 &&
    t.getUTCDate() === d;
}

const iso = (y: number, m: number, d: number): string | null => {
  const text = `${y}-${pad(m)}-${pad(d)}`;
  return isIsoDate(text) ? text : null;
};

const year = (y: string): number => y.length === 2 ? 2000 + Number(y)
  : Number(y);

/**
 * A "Fix to ..." proposal for a date typed another way: 27/10/2026,
 * 27-10-2026, 27.10.2026, 2026/10/27, "27 Oct 2026", "October 27, 2026".
 * Day first, as in the UAE: 03/04/2026 is 3 April. When both numbers
 * could be a month the proposal says which it read. Returns null for a
 * date already in order, or for text that is no date.
 */
export function suggestDate(raw: string): Fix | null {
  const s = raw.trim().toLowerCase();
  if (s === "" || isIsoDate(s)) return null;
  const done = (text: string | null, why: string): Fix | null =>
    text === null ? null : { label: `Fix to ${text}`, text, why };
  let m = /^(\d{4})[/.\-\s](\d{1,2})[/.\-\s](\d{1,2})$/.exec(s);
  if (m !== null) {
    return done(iso(Number(m[1]), Number(m[2]), Number(m[3])),
      "Read as year, month, day.");
  }
  m = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{2}|\d{4})$/.exec(s);
  if (m !== null) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), year(m[3]!)];
    if (a > 12 || b <= 12 && a <= 12) {
      const text = iso(y, b, a);
      if (text !== null) {
        return done(text, a <= 12 && b <= 12
          ? `Read as day ${a}, month ${b} (day first).`
          : "Read as day, month, year.");
      }
    }
    return done(iso(y, a, b), "Read as month, day, year.");
  }
  m = /^(\d{1,2})\s+([a-z]+)\.?,?\s+(\d{4})$/.exec(s);
  if (m !== null) {
    const mo = MONTHS.indexOf(m[2]!.slice(0, 3)) + 1;
    return mo === 0 ? null : done(iso(Number(m[3]), mo, Number(m[1])),
      "Read the month name.");
  }
  m = /^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/.exec(s);
  if (m !== null) {
    const mo = MONTHS.indexOf(m[1]!.slice(0, 3)) + 1;
    return mo === 0 ? null : done(iso(Number(m[3]), mo, Number(m[2])),
      "Read the month name.");
  }
  return null;
}
