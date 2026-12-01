/**
 * Pure date helpers for continuous feedback. ISO dates (YYYY-MM-DD) are
 * compared as strings and shifted by day number, so the demo's today
 * (data.people.asOf) is the only clock. Nothing here reads the system
 * date.
 */

/** The window a count or a summary covers: the days to the demo's today. */
export const WINDOW_DAYS = 90;

export interface DayWindow {
  from: string;
  to: string;
}

const pad = (n: number): string => String(n).padStart(2, "0");

/** Days since 1970-01-01 for an ISO date (proleptic Gregorian). */
export function dayNumber(iso: string): number {
  const [y0 = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The ISO date for a day number from dayNumber. */
export function isoFromDayNumber(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** An ISO date moved by a number of days (negative goes back). */
export function shiftDays(iso: string, days: number): string {
  return isoFromDayNumber(dayNumber(iso) + days);
}

/** The window of `days` days ending on `asOf`, that day included: the
 * default is the last 90 days, so 2026-12-01 gives 2026-09-03 to
 * 2026-12-01. */
export function lastDaysWindow(asOf: string,
  days: number = WINDOW_DAYS): DayWindow {
  return { from: shiftDays(asOf, -(days - 1)), to: asOf };
}

/** True when an ISO date falls in the window, both ends included. */
export function inWindow(on: string, w: DayWindow): boolean {
  return on >= w.from && on <= w.to;
}
