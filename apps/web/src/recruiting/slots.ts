import type { ScheduleRowData } from "../demo/data/time-types";
import type { MessageKey } from "../i18n/t";

/**
 * Interview slots from the people's own schedules: a slot is offered
 * only on a day shift, never on leave, a rest day or a public holiday,
 * inside the shift hours, and never over another booked interview of
 * the same person. Pure: the schedule rows and the bookings come in.
 * The schedule covers six weeks from its first Monday; a later day has
 * no schedule, and the answer says so instead of inventing one.
 */

export interface Booking { personId: string; iso: string; time: string }

export interface Slot { iso: string; time: string;
  /** The roster week is still a draft, so a shift may change. */
  draft: boolean }

export type DayState = "free" | "rest" | "leave" | "holiday" |
  "other-shift" | "no-schedule";

const mins = (t: string): number => Number(t.slice(0, 2)) * 60 +
  Number(t.slice(3, 5));

/** "08:00 to 17:00" as minutes, or null. */
function hoursOf(h: string | null): [number, number] | null {
  const m = h === null ? null : /^(\d\d:\d\d) to (\d\d:\d\d)$/.exec(h);
  return m === null ? null : [mins(m[1]!), mins(m[2]!)];
}

export function dayState(rows: readonly ScheduleRowData[], personId: string,
  iso: string): DayState {
  const cell = rows.find((r) => r.employeeId === personId)?.cells
    .find((c) => c.date === iso);
  if (cell === undefined) return "no-schedule";
  switch (cell.kind) {
    case "day": return "free";
    case "off": return "rest";
    case "leave": return "leave";
    case "holiday": return "holiday";
    default: return "other-shift";
  }
}

export const DAY_WORD: Record<DayState, string> = { free: "Working",
  rest: "Rest day", leave: "On leave", holiday: "Public holiday",
  "other-shift": "On a late or night shift",
  "no-schedule": "No schedule yet" };

/** The same words as catalogue keys, for the screens. */
export const DAY_KEY: Record<DayState, MessageKey> = {
  free: "swRecruiting.dayFree", rest: "swRecruiting.dayRest",
  leave: "swRecruiting.dayLeave", holiday: "swRecruiting.dayHoliday",
  "other-shift": "swRecruiting.dayOtherShift",
  "no-schedule": "swRecruiting.dayNoSchedule" };

const overlaps = (aStart: number, aLen: number, bStart: number,
  bLen: number): boolean => aStart < bStart + bLen &&
  bStart < aStart + aLen;

/** Is this person free at that start, for that long? */
export function isFree(rows: readonly ScheduleRowData[], personId: string,
  iso: string, time: string, minutes: number,
  booked: readonly Booking[]): boolean {
  const cell = rows.find((r) => r.employeeId === personId)?.cells
    .find((c) => c.date === iso);
  if (cell === undefined || cell.kind !== "day") return false;
  const hours = hoursOf(cell.hours);
  const start = mins(time);
  if (hours === null || start < hours[0] || start + minutes > hours[1]) {
    return false;
  }
  return !booked.some((b) => b.personId === personId && b.iso === iso &&
    overlaps(start, minutes, mins(b.time), minutes));
}

export interface SlotQuery {
  panelIds: readonly string[];
  rows: readonly ScheduleRowData[];
  weeks: readonly { from: string; to: string;
    status: "published" | "draft" }[];
  booked: readonly Booking[];
  /** Candidate start times in a day. */
  times: readonly string[];
  minutes: number;
  /** The first day that may be offered (the day after today). */
  fromIso: string;
  count: number;
}

/** The earliest slots where every person on the panel is free. */
export function suggestSlots(q: SlotQuery): Slot[] {
  const days = [...new Set(q.rows.flatMap((r) => r.cells.map((c) =>
    c.date)))].sort().filter((d) => d >= q.fromIso);
  const out: Slot[] = [];
  for (const iso of days) {
    for (const time of q.times) {
      if (q.panelIds.every((p) => isFree(q.rows, p, iso, time, q.minutes,
        q.booked))) {
        out.push({ iso, time, draft: q.weeks.some((w) =>
          w.from <= iso && iso <= w.to && w.status === "draft") });
        if (out.length >= q.count) return out;
      }
    }
  }
  return out;
}

/** The last day the schedule covers, or "". */
export const scheduleEnd = (rows: readonly ScheduleRowData[]): string =>
  rows[0]?.cells.at(-1)?.date ?? "";
