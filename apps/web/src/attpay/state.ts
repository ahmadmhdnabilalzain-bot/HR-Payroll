import type {
  AttendancePayPolicy,
  ExtraHoursRule,
  ShortDayRule,
} from "@payroll/engine";

/**
 * Attendance in pay (owner rulings 24bl and 24ch; competitor gap 16,
 * early leaving as a company policy). Two company policies, versioned
 * like the other pay settings (newest last, nothing edited in place):
 *
 * - `attendance.shortDayPay`: "flag" (default) keeps a short day, early
 *   leaving or hours below the standard, a flag for HR; "deduct-minutes"
 *   prices the minutes short at the basic hourly rate and asks the
 *   payslip to take them, capped by Article 25 in the engine;
 * - `attendance.graceMinutes`: minutes short a day that cost nothing;
 * - `attendance.extraHoursPay`: "flag" (default) or "pay", which turns
 *   time above the standard day not already paid as approved overtime
 *   into overtime pay.
 *
 * With the defaults nothing reaches a pay figure, so the story and the
 * headline figures are as before (ruling 24ch: flag only by default).
 */
export interface AttPayVersion {
  version: number;
  by: string;
  on: string;
  shortDay: ShortDayRule;
  graceMinutes: number;
  extraHours: ExtraHoursRule;
}

export interface AttPaySlice { attPay: AttPayVersion[] }

export type AttPayAction = { type: "attpay-policy"; by: string; on: string;
  shortDay: ShortDayRule; graceMinutes: number; extraHours: ExtraHoursRule };

export const ATTPAY_INITIAL: AttPaySlice = { attPay: [] };

export const ATT_DEFAULT: AttendancePayPolicy = { shortDay: "flag",
  graceMinutes: 0, extraHours: "flag" };

/** The largest grace a version keeps, a day's worth (whole minutes). */
export const GRACE_MAX = 240;

export const graceOf = (n: number): number =>
  Number.isFinite(n) ? Math.min(GRACE_MAX, Math.max(0, Math.floor(n)))
    : 0;

export const attPolicyOf = (s: Pick<AttPaySlice, "attPay">)
  : AttendancePayPolicy => {
  const v = s.attPay.at(-1);
  return v === undefined ? ATT_DEFAULT : { shortDay: v.shortDay,
    graceMinutes: v.graceMinutes, extraHours: v.extraHours };
};

/** Either policy moves pay. */
export const attPayIsOn = (p: AttendancePayPolicy): boolean =>
  p.shortDay !== "flag" || p.extraHours !== "flag";

export function reduceAttPay<S extends AttPaySlice>(s: S, a: AttPayAction)
  : S {
  switch (a.type) {
    case "attpay-policy":
      return { ...s, attPay: [...s.attPay, { version: s.attPay.length + 1,
        by: a.by, on: a.on, shortDay: a.shortDay,
        graceMinutes: graceOf(a.graceMinutes), extraHours: a.extraHours }] };
  }
}
