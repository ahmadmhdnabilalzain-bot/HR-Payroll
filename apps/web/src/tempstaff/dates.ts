/**
 * Plain calendar arithmetic on `YYYY-MM-DD` strings (no clock, no Date
 * object: the demo's day comes from the data's AS_OF). Days are counted
 * from 1970-01-01, a Thursday.
 */
const pad = (n: number, w = 2): string => String(n).padStart(w, "0");

export const isIso = (s: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(s)
  && isoOfDay(dayNumber(s)) === s;

/** Days since 1970-01-01 of a civil date (proleptic Gregorian). */
export function dayNumber(iso: string): number {
  const y0 = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function isoOfDay(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460)
    + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4)
    - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

export const addDays = (iso: string, n: number): string =>
  isoOfDay(dayNumber(iso) + n);

/** 0 for Monday to 6 for Sunday. */
export const weekday = (iso: string): number =>
  (((dayNumber(iso) + 3) % 7) + 7) % 7;

export const mondayOf = (iso: string): string =>
  addDays(iso, -weekday(iso));

export const isMonday = (iso: string): boolean => weekday(iso) === 0;

/** The seven dates of the week that starts on `monday`. */
export const weekDates = (monday: string): string[] =>
  [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(monday, i));

/** The same day some months later; a short month keeps its last day. */
export function addMonths(iso: string, n: number): string {
  const total = Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1
    + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  const last = isoOfDay(dayNumber(`${pad(m === 12 ? y + 1 : y, 4)}-` +
    `${pad(m === 12 ? 1 : m + 1)}-01`) - 1);
  const d = Math.min(Number(iso.slice(8, 10)), Number(last.slice(8, 10)));
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}
