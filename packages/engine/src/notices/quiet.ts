import type { NcQuiet } from "./types";

/**
 * Quiet hours in the company's clock (UAE, +04:00). A notice that falls
 * in a window is held until the window ends. Pure: the time is always
 * an ISO string passed in from the demo clock; this file never reads a
 * clock. Times are compared as text in one fixed form, so no Date
 * arithmetic is needed.
 */
export const UAE_OFFSET_MIN = 240;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const validQuiet = (q: NcQuiet): boolean =>
  HHMM.test(q.from) && HHMM.test(q.to) && q.from !== q.to;

const minOf = (hhmm: string): number =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

const pad = (n: number): string => String(n).padStart(2, "0");

const leap = (y: number): boolean =>
  (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

const monthDays = (y: number, m: number): number =>
  m === 2 ? (leap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;

/** A date (YYYY-MM-DD) moved by whole days, with no Date object. */
export function shiftDays(date: string, n: number): string {
  let y = Number(date.slice(0, 4));
  let m = Number(date.slice(5, 7));
  let d = Number(date.slice(8, 10)) + n;
  while (d < 1) {
    m -= 1;
    if (m < 1) { m = 12; y -= 1; }
    d += monthDays(y, m);
  }
  while (d > monthDays(y, m)) {
    d -= monthDays(y, m);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return `${String(y).padStart(4, "0")}-${pad(m)}-${pad(d)}`;
}

export interface UaeTime { date: string; minute: number }

/** The UAE day and minute of an ISO time. "Z" and "+hh:mm" are read;
 * no offset means the time is already UAE time. */
export function uaeTime(iso: string): UaeTime {
  const date = iso.slice(0, 10);
  const minute = Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
  let zone = 0;
  const off = /([+-])(\d\d):?(\d\d)$/.exec(iso);
  if (iso.endsWith("Z")) zone = 0;
  else if (off !== null) {
    const sign = off[1] === "-" ? -1 : 1;
    zone = sign * (Number(off[2]) * 60 + Number(off[3]));
  } else zone = UAE_OFFSET_MIN;
  const total = minute - zone + UAE_OFFSET_MIN;
  const days = Math.floor(total / 1440);
  const m = ((total % 1440) + 1440) % 1440;
  return { date: shiftDays(date, days), minute: m };
}

/** The UAE time as a fixed text: "YYYY-MM-DDTHH:MM+04:00". */
export const uaeStamp = (iso: string): string => {
  const t = uaeTime(iso);
  return `${t.date}T${pad(Math.floor(t.minute / 60))}:` +
    `${pad(t.minute % 60)}+04:00`;
};

/** True when the minute falls inside the window. */
export function inQuiet(minute: number, q: NcQuiet): boolean {
  if (!validQuiet(q)) return false;
  const from = minOf(q.from);
  const to = minOf(q.to);
  return from < to ? minute >= from && minute < to
    : minute >= from || minute < to;
}

/** The held-until stamp when the ISO time is in the window, else null. */
export function heldUntil(iso: string, q: NcQuiet): string | null {
  const t = uaeTime(iso);
  if (!inQuiet(t.minute, q)) return null;
  const from = minOf(q.from);
  const to = minOf(q.to);
  const endDate = from > to && t.minute >= from ? shiftDays(t.date, 1)
    : t.date;
  return `${endDate}T${q.to}+04:00`;
}

/** True when a held stamp has come due at the demo clock's time. */
export const isDue = (until: string, nowIso: string): boolean =>
  uaeStamp(nowIso) >= until;
