import type { RequestRow } from "../demo/time-off";

/**
 * Calendar arithmetic for "Who is off", on ISO dates (YYYY-MM-DD). It
 * uses integer day numbers, not Date objects: the window opens on the
 * demo clock's day and must not depend on the machine's clock. A day
 * number counts days from 1970-01-01 (a Thursday), so 0 is Thursday.
 */

const pad = (n: number): string => String(n).padStart(2, "0");

/** Days from 1970-01-01 to the ISO date (proleptic Gregorian). */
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

/** The ISO date of a day number (the inverse of `dayNumber`). */
export function isoOfDay(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Day of the week: 0 is Sunday, 6 is Saturday. */
export function weekdayOf(iso: string): number {
  return (((dayNumber(iso) + 4) % 7) + 7) % 7;
}

export const addDays = (iso: string, k: number): string =>
  isoOfDay(dayNumber(iso) + k);

/** The Saturday and Sunday of the weekend (the calendar's weekend). */
export const isWeekend = (iso: string): boolean => {
  const w = weekdayOf(iso);
  return w === 0 || w === 6;
};

/** The Monday of the week that holds the day. */
export const weekStartOf = (iso: string): string =>
  addDays(iso, -((weekdayOf(iso) + 6) % 7));

/** The consecutive days from `from`, `count` of them. */
export function daysFrom(from: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(from, i));
}

/** Every day of a month, `ym` being YYYY-MM. */
export function monthDays(ym: string): string[] {
  const first = `${ym}-01`;
  const next = shiftMonth(ym, 1);
  const count = dayNumber(`${next}-01`) - dayNumber(first);
  return daysFrom(first, count);
}

/** The month `by` months from `ym` (YYYY-MM). */
export function shiftMonth(ym: string, by: number): string {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const idx = y * 12 + (m - 1) + by;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/** Booked and waiting time off that overlaps a span of days (inclusive). */
export function offIn(rows: readonly RequestRow[], from: string,
  to: string): RequestRow[] {
  return rows.filter((r) => (r.state === "booked" || r.state === "waiting")
    && r.startDate <= to && r.endDate >= from);
}

/** One week of the phone list: its Monday, and the requests that start
 * in it (a request that began before the window starts in its first
 * week, so each request is listed once). */
export interface WeekGroup {
  weekStart: string;
  rows: RequestRow[];
}

/** Requests grouped by the week they start in, in date order. */
export function groupByWeek(rows: readonly RequestRow[],
  days: readonly string[]): WeekGroup[] {
  const first = days[0] ?? "";
  const byWeek = new Map<string, RequestRow[]>();
  for (const r of [...rows].sort((a, b) =>
    a.startDate.localeCompare(b.startDate))) {
    const start = r.startDate < first ? first : r.startDate;
    const key = weekStartOf(start);
    byWeek.set(key, [...(byWeek.get(key) ?? []), r]);
  }
  return [...byWeek].sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, weekRows]) => ({ weekStart, rows: weekRows }));
}
