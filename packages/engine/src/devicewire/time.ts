import { EngineError } from "../errors";
import { daysInMonth, fromDayNumber, toDayNumber } from "../dates";

/**
 * Wall-clock text and epoch seconds, with the device's offset from UTC
 * passed in (minutes, east positive). No clock, no zone database.
 */
const LOCAL = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;
const DAY = 86400;

const pad = (n: number, w = 2): string => String(n).padStart(w, "0");

/** Epoch seconds of a device wall-clock time, or null if not real. */
export function localToEpoch(local: string, offsetMinutes: number):
  number | null {
  const m = LOCAL.exec(local.trim());
  if (m === null) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map((p) => Number(p ?? 0)) as
    [number, number, number, number, number, number];
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  if (h > 23 || mi > 59 || s > 59) return null;
  const day = toDayNumber(`${pad(y, 4)}-${pad(mo)}-${pad(d)}`);
  return day * DAY + h * 3600 + mi * 60 + s - offsetMinutes * 60;
}

/** Epoch seconds as the device's wall clock, `YYYY-MM-DDTHH:MM:SS`. */
export function epochToLocal(epoch: number, offsetMinutes: number): string {
  const t = epoch + offsetMinutes * 60;
  const day = Math.floor(t / DAY);
  const rest = t - day * DAY;
  const clock = `${pad(Math.floor(rest / 3600))}:` +
    `${pad(Math.floor((rest % 3600) / 60))}:${pad(rest % 60)}`;
  return `${fromDayNumber(day)}T${clock}`;
}

/** The ISO date of the device's calendar day an instant falls on. */
export function localDay(epoch: number, offsetMinutes: number): string {
  return epochToLocal(epoch, offsetMinutes).slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday, and the hour, on the device's clock. */
export function localWeekdayHour(epoch: number, offsetMinutes: number):
  { weekday: number; hour: number } {
  const t = epoch + offsetMinutes * 60;
  const day = Math.floor(t / DAY);
  return { weekday: (((day + 4) % 7) + 7) % 7,
    hour: Math.floor((t - day * DAY) / 3600) };
}

/** "+04:00", "-05:30". */
export function formatOffset(offsetMinutes: number): string {
  if (!Number.isInteger(offsetMinutes) || Math.abs(offsetMinutes) > 1080) {
    throw new EngineError("INVALID_OFFSET",
      "offset must be whole minutes within 18 hours",
      { offsetMinutes: String(offsetMinutes) });
  }
  const abs = Math.abs(offsetMinutes);
  return `${offsetMinutes < 0 ? "-" : "+"}${pad(Math.floor(abs / 60))}:` +
    pad(abs % 60);
}
