/**
 * Pure date maths for Contracts. Days are ISO "YYYY-MM-DD" text and the
 * sums run on whole day numbers, so no Date object and no clock is read
 * here: the caller passes today's date (the demo's AS_OF clock). This
 * file never decides anything but arithmetic, so it is tested alone.
 */
export type Iso = string;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const LEAP = (y: number): boolean => y % 4 === 0 && (y % 100 !== 0 ||
  y % 400 === 0);
const MONTH_DAYS = (y: number, m: number): number =>
  [31, LEAP(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
const pad = (x: number, w: number): string => String(x).padStart(w, "0");

/** Is this a real calendar day in 2000 to 2099? */
export function isIso(t: string): boolean {
  const m = ISO.exec(t);
  if (m === null) return false;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  return y >= 2000 && y <= 2099 && mo >= 1 && mo <= 12 && d >= 1 &&
    d <= MONTH_DAYS(y, mo);
}

/** Days since 1970-01-01 (civil-from-days, proleptic Gregorian). */
export function dayNumber(iso: Iso): number {
  const m = ISO.exec(iso)!;
  let y = Number(m[1]);
  const mo = Number(m[2]), d = Number(m[3]);
  y -= mo <= 2 ? 1 : 0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (mo + (mo > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function fromDayNumber(n: number): Iso {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const mo = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (mo <= 2 ? 1 : 0);
  return `${pad(y, 4)}-${pad(mo, 2)}-${pad(d, 2)}`;
}

export const addDays = (iso: Iso, n: number): Iso =>
  fromDayNumber(dayNumber(iso) + n);

/** Days from `a` to `b` (positive when b is later). */
export const daysBetween = (a: Iso, b: Iso): number =>
  dayNumber(b) - dayNumber(a);

/** Add whole months, keeping the day or clamping to the month's end. */
export function addMonths(iso: Iso, n: number): Iso {
  const m = ISO.exec(iso)!;
  const idx = Number(m[1]) * 12 + (Number(m[2]) - 1) + n;
  const y = Math.floor(idx / 12), mo = (idx % 12) + 1;
  const d = Math.min(Number(m[3]), MONTH_DAYS(y, mo));
  return `${pad(y, 4)}-${pad(mo, 2)}-${pad(d, 2)}`;
}

/** The last day of a term that starts on `start` and runs `months`. */
export const endOfTerm = (start: Iso, months: number): Iso =>
  addDays(addMonths(start, months), -1);

/** Whole months a term covers (the end day counts), rounded down. */
export function termMonths(start: Iso, end: Iso): number {
  const m = ISO.exec(start)!, e = ISO.exec(addDays(end, 1))!;
  let n = (Number(e[1]) - Number(m[1])) * 12 + Number(e[2]) - Number(m[2]);
  if (Number(e[3]) < Number(m[3])) n -= 1;
  return Math.max(0, n);
}

/** The last day notice may be given: the end less the notice days. */
export const noticeDate = (end: Iso, noticeDays: number): Iso =>
  addDays(end, -noticeDays);

/** The day a renewal takes effect if it runs on: the day after the end. */
export const renewalDefault = (end: Iso): Iso => addDays(end, 1);

/** The day a reminder is due: `lead` days before `on`. */
export const reminderDate = (on: Iso, lead: number): Iso =>
  addDays(on, -lead);

/** Is today at or after the reminder day for `on`? */
export const remindDue = (on: Iso, lead: number, today: Iso): boolean =>
  today >= reminderDate(on, lead);

/** "2026-11" for a day: the key the renewal calendar groups on. */
export const monthKey = (iso: Iso): string => iso.slice(0, 7);

export interface TermCheck {
  ok: boolean;
  why: "start" | "end" | "order" | "notice" | "months" | null;
}

/** Are the dates a contract carries consistent? */
export function termCheck(start: Iso, end: Iso, noticeDays: number,
  months: number): TermCheck {
  if (!isIso(start)) return { ok: false, why: "start" };
  if (!isIso(end)) return { ok: false, why: "end" };
  if (end < start) return { ok: false, why: "order" };
  if (!Number.isInteger(noticeDays) || noticeDays < 0 || noticeDays > 365) {
    return { ok: false, why: "notice" };
  }
  if (!Number.isInteger(months) || months < 1 || months > 600) {
    return { ok: false, why: "months" };
  }
  return { ok: true, why: null };
}
