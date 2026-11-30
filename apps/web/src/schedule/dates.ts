/**
 * Calendar arithmetic for the schedules, on ISO dates and "HH:MM"
 * times, with integers only. The demo has no wall clock (no Date.now,
 * no new Date): "today" is the demo's AS_OF day, handed in by callers.
 * Weekdays count 0 Sunday to 6 Saturday, like the rest of the demo.
 */

/** Days since 1970-01-01 of an ISO date (proleptic Gregorian). */
export function dayNumber(iso: string): number {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split("-").map(Number);
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** The ISO date of a day number. */
export function isoOf(n: number): string {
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
  const p = (x: number): string => String(x).padStart(2, "0");
  return `${String(y).padStart(4, "0")}-${p(m)}-${p(d)}`;
}

export const addDays = (iso: string, n: number): string =>
  isoOf(dayNumber(iso) + n);

/** 0 Sunday .. 6 Saturday. 1970-01-01 was a Thursday. */
export const weekdayOf = (iso: string): number =>
  (((dayNumber(iso) + 4) % 7) + 7) % 7;

/** True for "HH:MM", 00:00 to 23:59. */
export const validTime = (t: string): boolean =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

/** Minutes since midnight of a valid "HH:MM". */
export const minutesOf = (t: string): number =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export const timeOf = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${
    String(minutes % 60).padStart(2, "0")}`;

/** The shape of a schedule that decides which days it runs on. */
export interface Rhythm {
  freq: "daily" | "weekly" | "monthly";
  /** Weekly: 0 Sunday to 6 Saturday. */
  weekday: number;
  /** Monthly: 1 to 28 (a day every month has). */
  day: number;
}

/** Does the schedule run on this date? */
export function runsOn(r: Rhythm, iso: string): boolean {
  if (r.freq === "daily") return true;
  if (r.freq === "weekly") return weekdayOf(iso) === r.weekday;
  return Number(iso.slice(8, 10)) === r.day;
}

/**
 * The first run strictly after `now` ("YYYY-MM-DDTHH:MM"): the
 * schedule's own time on the first day that fits. Searches 62 days,
 * which covers every rhythm.
 */
export function nextRun(r: Rhythm, time: string, now: string): string {
  const today = now.slice(0, 10);
  for (let i = 0; i <= 62; i++) {
    const day = addDays(today, i);
    if (runsOn(r, day) && `${day}T${time}` > now) return `${day}T${time}`;
  }
  throw new Error(`No run found within 62 days of ${now} for ${
    JSON.stringify(r)}`);
}

/** Every run in (from, to], oldest first (both "YYYY-MM-DDTHH:MM"). */
export function runsBetween(r: Rhythm, time: string, from: string,
  to: string): string[] {
  const out: string[] = [];
  const last = dayNumber(to);
  for (let n = dayNumber(from); n <= last; n++) {
    const at = `${isoOf(n)}T${time}`;
    if (runsOn(r, isoOf(n)) && at > from && at <= to) out.push(at);
  }
  return out;
}
