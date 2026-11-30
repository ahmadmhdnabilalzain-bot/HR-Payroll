import { mulDiv, type Fils } from "../money";

/**
 * Part-day leave (LEA-020): pure rules. Whole minutes and fils only; no
 * clock, no random source. The standard day (and the reduced Ramadan
 * day) is passed in by the caller from its own policy; nothing here
 * decides what the standard day is.
 *
 * Simplification, stated plainly: the working window of a day starts at
 * `dayStart` and lasts the standard minutes; the break is not modelled.
 */
export type PartleaveKind = "half-am" | "half-pm" | "hours";

export const PARTLEAVE_KINDS: readonly PartleaveKind[] =
  ["half-am", "half-pm", "hours"];

/** Thousandths of a day: 500 is half a day. */
export type PartleaveMilliDays = number;

export interface PartleaveSpan {
  kind: PartleaveKind;
  /** Minutes after midnight; used by "hours" only. */
  from: number | null;
  to: number | null;
}

/** A half day is half the standard day, rounded down to a minute. */
export const partleaveHalfMinutes = (standard: number): number =>
  Math.floor(standard / 2);

/** Minutes the request takes off the day; 0 when the span is not valid
 * (an end before the start, or a missing time). */
export function partleaveMinutes(span: PartleaveSpan, standard: number)
  : number {
  if (standard <= 0) return 0;
  if (span.kind !== "hours") return partleaveHalfMinutes(standard);
  if (span.from === null || span.to === null) return 0;
  return span.to > span.from ? span.to - span.from : 0;
}

/** The part of the day the request covers, as minutes after midnight
 * [start, end). Null when the span is not valid. */
export function partleaveWindow(span: PartleaveSpan, standard: number,
  dayStart: number): [number, number] | null {
  const m = partleaveMinutes(span, standard);
  if (m <= 0) return null;
  if (span.kind === "half-am") return [dayStart, dayStart + m];
  if (span.kind === "half-pm") {
    return [dayStart + standard - m, dayStart + standard];
  }
  return [span.from as number, span.to as number];
}

/** Minutes to thousandths of a day on the standard day, rounded half
 * up. A part-day request never rounds to a whole day by itself. */
export function partleaveMilliDays(minutes: number, standard: number)
  : PartleaveMilliDays {
  if (standard <= 0 || minutes <= 0) return 0;
  return Math.floor((minutes * 1000 * 2 + standard) / (standard * 2));
}

export type PartleaveRefusal = "span" | "too-short" | "hours-off" |
  "outside-day" | "whole-day-leave" | "part-day-overlap" | "over-cap";

export interface PartleaveCheckIn {
  span: PartleaveSpan;
  standard: number;
  dayStart: number;
  /** Company settings. */
  minMinutes: number;
  hoursAllowed: boolean;
  /** Whole-day leave (waiting or booked) already covers this date. */
  wholeDayLeave: boolean;
  /** Windows and minutes of the person's other live part-day requests
   * on this date. */
  others: readonly { window: [number, number]; minutes: number }[];
  /** Minutes already worked on the date (from the clock), or 0. */
  worked: number;
}

export interface PartleaveCheck {
  ok: boolean;
  reason: PartleaveRefusal | null;
  minutes: number;
  /** Minutes still free on the day once the others and the work are
   * counted. */
  room: number;
}

/** Whether two windows share any minute. */
export const partleaveOverlaps = (a: [number, number],
  b: [number, number]): boolean => a[0] < b[1] && b[0] < a[1];

/** The rules that decide whether a part-day request may be made, in
 * the order a person meets them. */
export function partleaveCheck(i: PartleaveCheckIn): PartleaveCheck {
  const minutes = partleaveMinutes(i.span, i.standard);
  const used = i.others.reduce((n, o) => n + o.minutes, 0) + i.worked;
  const room = Math.max(0, i.standard - used);
  const no = (reason: PartleaveRefusal): PartleaveCheck =>
    ({ ok: false, reason, minutes, room });
  const win = partleaveWindow(i.span, i.standard, i.dayStart);
  if (win === null) return no("span");
  if (i.span.kind === "hours" && !i.hoursAllowed) return no("hours-off");
  if (minutes < i.minMinutes) return no("too-short");
  if (win[0] < i.dayStart || win[1] > i.dayStart + i.standard) {
    return no("outside-day");
  }
  if (i.wholeDayLeave) return no("whole-day-leave");
  if (i.others.some((o) => partleaveOverlaps(win, o.window))) {
    return no("part-day-overlap");
  }
  if (minutes > room) return no("over-cap");
  return { ok: true, reason: null, minutes, room };
}

export interface PartleaveBalanceEffect {
  minutes: number;
  /** Whole hours and the remaining minutes, for words. */
  hours: number;
  restMinutes: number;
  milliDays: PartleaveMilliDays;
  /** Balance left in thousandths of a day, or null when not known. */
  leftMilli: number | null;
  enough: boolean;
}

/** What an annual-leave part day would take from the balance. The real
 * balance is never changed here. */
export function partleaveBalanceEffect(minutes: number, standard: number,
  balanceMilli: number | null): PartleaveBalanceEffect {
  const milliDays = partleaveMilliDays(minutes, standard);
  const left = balanceMilli === null ? null : balanceMilli - milliDays;
  return { minutes, hours: Math.floor(minutes / 60),
    restMinutes: minutes % 60, milliDays, leftMilli: left,
    enough: left === null || left >= 0 };
}

/** The unpaid-hours pay effect: the monthly basis over `divisor` days
 * is a day's pay; the hours are the same share of the standard day.
 * Rounded half up to the fils. 30 is the demo's convention, not a rule
 * this function decides. */
export function partleavePayEffect(minutes: number, standard: number,
  monthlyBasis: Fils, divisor: number): Fils {
  if (standard <= 0 || minutes <= 0 || divisor <= 0) return 0n as Fils;
  return mulDiv(monthlyBasis, BigInt(minutes),
    BigInt(divisor) * BigInt(standard), "HALF_UP");
}
