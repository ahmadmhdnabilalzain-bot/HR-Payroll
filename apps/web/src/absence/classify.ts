import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { policyOf } from "./state";

/**
 * How a worked day is classed (24bk, owner rulings 24bj point 4 and
 * 24bl). Whole minutes only; no clock is read here.
 *
 * - under the half-day minimum (default 3 h): an absence;
 * - from the minimum to the half-day length (default 4 h), both ends
 *   included: a half day;
 * - above a half day and below the standard day (default 8 h): below
 *   the standard. It is FLAGGED for HR, never turned into a deduction
 *   by a guess: what a not-justified shortfall costs is a client
 *   policy that is not set (default: no deduction);
 * - the standard day or more: a full day.
 *
 * Every number is a company setting kept in the versioned absence
 * policy (absence/state.ts, `absencePolicy`); the defaults below apply
 * until a version holds a value. Ramadan and other reductions come
 * from the rule pack through `d.intelOps.ramadanCut`, never from here.
 */
export const DEFAULTS = {
  /** `absence.halfDayHours`. */
  halfDayHours: 4,
  /** `absence.halfDayMinHours`. */
  halfDayMinHours: 3,
  /** `absence.unjustifiedDeductionDays`: days of pay per unjustified
   * absent day. */
  unjustifiedDeductionDays: 1,
  /** `attendance.standardHours`. */
  standardHours: 8,
  /** `attendance.breakMinutes`. */
  breakMinutes: 60,
} as const;

export type DayPolicyKey = keyof typeof DEFAULTS;

export interface DayPolicy {
  halfDayMinutes: number;
  halfMinMinutes: number;
  standardMinutes: number;
  breakMinutes: number;
  unjustifiedDays: number;
}

const num = (v: number | boolean | undefined, d: number): number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d;

/** The day rules in force (the company's, else the defaults). */
export function dayPolicyOf(s: Pick<DemoState, "absencePolicy">):
  DayPolicy {
  const v = policyOf(s);
  return {
    halfDayMinutes: Math.round(num(v["halfDayHours"],
      DEFAULTS.halfDayHours) * 60),
    halfMinMinutes: Math.round(num(v["halfDayMinHours"],
      DEFAULTS.halfDayMinHours) * 60),
    standardMinutes: Math.round(num(v["standardHours"],
      DEFAULTS.standardHours) * 60),
    breakMinutes: Math.round(num(v["breakMinutes"],
      DEFAULTS.breakMinutes)),
    unjustifiedDays: num(v["unjustifiedDeductionDays"],
      DEFAULTS.unjustifiedDeductionDays),
  };
}

export type DayClass = "absence" | "half" | "below" | "full";

/** The standard day on a date, less the rule pack's Ramadan cut when
 * the company's Ramadan period covers the date. */
export function standardMinutesOn(d: DemoData, s: DemoState,
  date: string): number {
  const base = dayPolicyOf(s).standardMinutes;
  const r = s.shifts.ramadan;
  const cut = r !== null && date >= r.from && date <= r.to
    ? d.intelOps.ramadanCut(date) : 0;
  return Math.max(0, base - cut);
}

/** Class of a day of `worked` minutes against `standard` minutes. */
export function classifyDay(worked: number, standard: number,
  p: Pick<DayPolicy, "halfDayMinutes" | "halfMinMinutes">): DayClass {
  if (worked >= standard) return "full";
  if (worked < p.halfMinMinutes) return "absence";
  if (worked <= p.halfDayMinutes) return "half";
  return "below";
}

/** "6h 30m": the words for a count of minutes. */
export function hm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
