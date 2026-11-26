/**
 * Pure helpers for XLSX cell values: column letters, number formats
 * and serial dates.
 */

/** `C7` to zero-based column 2 and row 7; null when malformed. */
export function cellRef(ref: string): { col: number; row: number } | null {
  const m = /^([A-Z]{1,3})(\d{1,7})$/.exec(ref);
  if (m === null) return null;
  let col = 0;
  for (const ch of m[1]!) col = col * 26 + (ch.charCodeAt(0) - 64);
  return { col: col - 1, row: Number(m[2]) };
}

const DATE_IDS = new Set([14, 15, 16, 17, 22]);
const TIME_IDS = new Set([18, 19, 20, 21, 45, 46, 47]);

export interface NumFmt {
  date: boolean;
  time: boolean;
}

/** Built-in id or custom code to "has a date part" and "has a time". */
export function formatKind(id: number, code: string | undefined): NumFmt {
  if (DATE_IDS.has(id)) return { date: true, time: id === 22 };
  if (TIME_IDS.has(id)) return { date: false, time: true };
  if (code === undefined) return { date: false, time: false };
  const bare = code.replace(/"[^"]*"/g, "").replace(/\[[^\]]*\]/g, "")
    .replace(/\\./g, "");
  return { date: /[dy]/i.test(bare), time: /h/i.test(bare) };
}

const DAY_MS = 86400000;
const EPOCH_1900 = Date.UTC(1899, 11, 30);
const EPOCH_1904 = Date.UTC(1904, 0, 1);

/** A serial number as ISO date, `HH:MM`, or both (by the format). */
export function serialToText(serial: number, f: NumFmt,
  date1904: boolean): string {
  const days = Math.floor(serial);
  const minutes = Math.round((serial - days) * 1440);
  const base = (date1904 ? EPOCH_1904 : EPOCH_1900) + days * DAY_MS;
  const d = new Date(base + minutes * 60000);
  const iso = d.toISOString();
  const day = iso.slice(0, 10);
  const hm = iso.slice(11, 16);
  if (f.date && f.time) return `${day} ${hm}`;
  return f.date ? day : hm;
}
