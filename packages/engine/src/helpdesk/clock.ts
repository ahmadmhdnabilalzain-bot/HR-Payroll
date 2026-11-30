/**
 * The helpdesk's time: whole minutes counted from 1970-01-01 00:00 on
 * the company's own calendar (the server adds the Dubai offset before
 * it calls in, so two times subtract). Pure: no Date object, no clock.
 */
export const DAY = 1440;

/** Days since 1970-01-01 of an ISO day (civil days, no Date object). */
export function dayNo(iso: string): number {
  const y0 = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = m > 2 ? m - 3 : m + 9;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) +
    doy;
  return era * 146097 + doe - 719468;
}

/** The ISO day for a day number. */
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

/** The minute for an ISO day and a time of day. */
export const minuteAt = (iso: string, hh = 9, mm = 0): number =>
  dayNo(iso) * DAY + hh * 60 + mm;

export const dayOf = (m: number): string => isoOfDay(Math.floor(m / DAY));

export const clockText = (m: number): string => {
  const t = ((m % DAY) + DAY) % DAY;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:` +
    `${String(t % 60).padStart(2, "0")}`;
};

/** 0 Sunday to 6 Saturday (1970-01-01 was a Thursday). */
const weekday = (day: number): number => (((day + 4) % 7) + 7) % 7;

/** The working calendar: days, and opening and closing minute of day. */
export interface Cal {
  /** 0 Sunday to 6 Saturday. */
  workDays: readonly number[];
  startMin: number;
  endMin: number;
}

const LIMIT = 4000;

/** Working minutes of one day inside [a, b) (minutes of that day). */
function dayPart(day: number, a: number, b: number, cal: Cal): number {
  if (!cal.workDays.includes(weekday(day))) return 0;
  const lo = Math.max(a, cal.startMin), hi = Math.min(b, cal.endMin);
  return hi > lo ? hi - lo : 0;
}

/** Working minutes between two minutes (zero when `to` is not later).
 * A null calendar counts every minute. */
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
