import type { DeskSettings } from "./model";

/**
 * The helpdesk's time: whole minutes counted from day zero of the demo's
 * calendar (so two times subtract). The demo has no real clock; "now" is
 * the demo day at 09:00 plus the minutes the clock was moved on. Pure.
 */
export const DAY = 1440;
export const START_OF_DAY = 9 * 60;

/** Days since 1970-01-01 of an ISO day. */
export const dayNo = (iso: string): number =>
  Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) / 86400000;

/** The ISO day for a day number (no Date object: civil from days). */
export function isoOfDay(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  const p2 = (x: number): string => String(x).padStart(2, "0");
  return `${String(year)}-${p2(month)}-${p2(day)}`;
}

/** The minute for a demo day and a time of day. */
export const minuteAt = (iso: string, hh = 9, mm = 0): number =>
  dayNo(iso) * DAY + hh * 60 + mm;

/** The demo's now. */
export const nowOf = (asOf: string, offset: number): number =>
  minuteAt(asOf) + offset;

export const dayOf = (m: number): string => isoOfDay(Math.floor(m / DAY));

export const clockText = (m: number): string => {
  const t = ((m % DAY) + DAY) % DAY;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:` +
    `${String(t % 60).padStart(2, "0")}`;
};

/** 0 Sunday to 6 Saturday. */
const weekday = (day: number): number => (day + 4) % 7;

export type Cal = Pick<DeskSettings, "workDays" | "startMin" | "endMin">;

const LIMIT = 4000;

/** Working minutes of one day inside [a, b) (minutes of that day). */
function dayPart(day: number, a: number, b: number, cal: Cal): number {
  if (!cal.workDays.includes(weekday(day))) return 0;
  const lo = Math.max(a, cal.startMin), hi = Math.min(b, cal.endMin);
  return hi > lo ? hi - lo : 0;
}

/** Working minutes between two minutes (zero when `to` is not later). */
export function workedBetween(from: number, to: number, cal: Cal | null):
  number {
  if (to <= from) return 0;
  if (cal === null) return to - from;
  let total = 0;
  const d0 = Math.floor(from / DAY), d1 = Math.floor(to / DAY);
  for (let d = d0, n = 0; d <= d1 && n < LIMIT; d += 1, n += 1) {
    const a = d === d0 ? from - d * DAY : 0;
    const b = d === d1 ? to - d * DAY : DAY;
    total += dayPart(d, a, b, cal);
  }
  return total;
}

/** The minute that is `n` working minutes after `from`. */
export function addWorked(from: number, n: number, cal: Cal | null):
  number {
  if (cal === null) return from + n;
  let left = n;
  let d = Math.floor(from / DAY);
  let at = from - d * DAY;
  for (let i = 0; i < LIMIT; i += 1, d += 1, at = 0) {
    if (!cal.workDays.includes(weekday(d))) continue;
    const lo = Math.max(at, cal.startMin);
    if (lo >= cal.endMin) continue;
    const room = cal.endMin - lo;
    if (left <= room) return d * DAY + lo + left;
    left -= room;
  }
  return from + n;
}
