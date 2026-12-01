/**
 * Day arithmetic for the plan's dates. Pure: it never reads the clock
 * (the demo's day is data.people.asOf). Dates are "YYYY-MM-DD" and a
 * day is counted from 1970-01-01, using the civil calendar (the proleptic
 * Gregorian one), so a month end or a leap day comes out right.
 */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number): string => String(n).padStart(2, "0");

/** True for a real calendar day written "YYYY-MM-DD". */
export function isIsoDay(s: string): boolean {
  return dayNumber(s) !== null;
}

function leap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function daysIn(y: number, m: number): number {
  if (m === 2) return leap(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** The day count of an ISO date, or null when it is not a real day. */
export function dayNumber(iso: string): number | null {
  const m = ISO.exec(iso);
  if (m === null) return null;
  const y0 = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > daysIn(y0, mo)) return null;
  const y = mo <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (mo + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The ISO date of a day count (the inverse of dayNumber). */
export function isoOfDay(n: number): string {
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
  return `${y}-${pad(mo)}-${pad(d)}`;
}

/** The date `days` after `iso` (before it when negative), or null. */
export function addDays(iso: string, days: number): string | null {
  const n = dayNumber(iso);
  return n === null ? null : isoOfDay(n + days);
}

/**
 * The review meetings of a plan: `count` of them, one every `every`
 * days, the first `every` days after the start (a review two weeks in,
 * then every two weeks). Empty when the start is not a real day.
 */
export function reviewDates(startOn: string, count: number,
  every: number): string[] {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const due = addDays(startOn, every * i);
    if (due === null) return [];
    out.push(due);
  }
  return out;
}
