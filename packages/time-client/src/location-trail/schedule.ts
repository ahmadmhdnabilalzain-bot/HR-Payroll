import type { ShiftWindow } from "./types";

/** Never more often than once every 10 minutes. */
export const MIN_INTERVAL_MINUTES = 10;
/** The default gap between two points. */
export const DEFAULT_INTERVAL_MINUTES = 60;
/** At most this many points in one shift, whatever the interval. */
export const MAX_SAMPLES_PER_SHIFT = 24;

const pad = (n: number): string => String(n).padStart(2, "0");

/** Minutes from midnight as `HH:MM`. */
export const hhmm = (m: number): string =>
  `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

/** `YYYY-MM-DD` and minutes as local `YYYY-MM-DDTHH:MM`. */
export const localAt = (date: string, minute: number): string =>
  `${date}T${hhmm(minute)}`;

/** True when a minute of the day falls inside the shift window. */
export const insideShift = (w: ShiftWindow, minute: number): boolean =>
  minute >= w.startMin && minute <= w.endMin;

/**
 * The sample times of one shift: from the shift's start, one every
 * `intervalMin` minutes (raised to the 10-minute minimum), never after
 * the shift's end, and never more than `cap` (itself at most the
 * per-shift maximum). A window that ends before it starts has none.
 */
export function sampleSchedule(w: ShiftWindow,
  intervalMin = DEFAULT_INTERVAL_MINUTES,
  cap = MAX_SAMPLES_PER_SHIFT): string[] {
  const step = Math.max(MIN_INTERVAL_MINUTES, Math.floor(intervalMin));
  const most = Math.max(0, Math.min(MAX_SAMPLES_PER_SHIFT,
    Math.floor(cap)));
  const out: string[] = [];
  for (let m = w.startMin; insideShift(w, m) && out.length < most;
    m += step) {
    out.push(localAt(w.date, m));
  }
  return out;
}
