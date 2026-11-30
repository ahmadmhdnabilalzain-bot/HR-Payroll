import {
  checkProbationOnce,
  type PriorProbation,
} from "@payroll/engine";
import { addMonths } from "../hirecost/model";

/**
 * Part-time hours and the probation log (the state of one module).
 * Records start empty: no person has contract hours and the
 * company's full-time week is not set, so the default story is
 * untouched. Hours are numbers with at most two decimals. Nothing is
 * deleted: a probation record is voided with a reason. The product
 * holds no full-time week of its own: the company types it. Pure.
 */
export interface PtLog { seq: number; what: string; by: string; on: string }

export interface ProbRec {
  id: string;
  empId: string;
  /** ISO start date. */
  start: string;
  months: number;
  /** HR recorded it as a different employer or separate company. */
  otherEntity: boolean;
  note: string;
  by: string;
  on: string;
  voided: { by: string; on: string; reason: string } | null;
}

export interface PartTimeState {
  /** The company's own full-time week, hours; null until it is set. */
  fullTimeHours: number | null;
  /** Contract hours a week per person; a missing key is full-time. */
  hours: Record<string, number>;
  probations: ProbRec[];
  log: PtLog[];
  seq: number;
}
export interface PartTimeSlice { partTime: PartTimeState }

export const PARTTIME_INITIAL: PartTimeSlice = { partTime: {
  fullTimeHours: null, hours: {}, probations: [], log: [], seq: 1 } };

export const MAX_NOTE = 200;
export const MAX_WEEK = 168;
export const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Hours above 0 and within a week, at most two decimals. */
export const isHours = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n > 0 &&
  n <= MAX_WEEK && Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

export type HoursWhy = "bad-hours" | "need-week" | "not-part-time";

/** Why contract hours cannot be saved, or null. */
export function whyNotHours(hours: number, week: number | null):
  HoursWhy | null {
  if (!isHours(hours)) return "bad-hours";
  if (week === null) return "need-week";
  return hours >= week ? "not-part-time" : null;
}

/** Whole months from `a` to `b` (day of month counted), at least 0. */
export function monthsBetween(a: string, b: string): number {
  const m = (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 +
    Number(b.slice(5, 7)) - Number(a.slice(5, 7));
  const n = Number(b.slice(8, 10)) >= Number(a.slice(8, 10)) ? m : m - 1;
  return Math.max(0, n);
}

/** One probation as the engine reads it, with its end date. */
export interface Period extends PriorProbation { end: string;
  /** "workforce" (the joining record) or a log record id. */
  from: string }

/** The probation the workforce record holds, or null. */
export function workforcePeriod(e: { joiningDate: string;
  probationMonths: number; probationEndDate: string | null },
asOf: string): Period | null {
  if (e.probationEndDate === null) return null;
  const months = e.probationMonths >= 1 ? e.probationMonths
    : Math.max(1, monthsBetween(e.joiningDate, e.probationEndDate));
  return { startDate: e.joiningDate, months, passed:
    e.probationEndDate <= asOf, end: e.probationEndDate,
  from: "workforce" };
}

/** The same-employer probations of a person: workforce, then log. */
export function periodsOf(e: { id: string; joiningDate: string;
  probationMonths: number; probationEndDate: string | null },
recs: readonly ProbRec[], asOf: string): Period[] {
  const w = workforcePeriod(e, asOf);
  const logged = recs.filter((r) => r.empId === e.id && !r.otherEntity &&
    r.voided === null).map((r): Period => {
    const end = addMonths(r.start, r.months);
    return { startDate: r.start, months: r.months, passed: end <= asOf,
      end, from: r.id };
  });
  return [...(w === null ? [] : [w]), ...logged]
    .sort((x, y) => x.startDate < y.startDate ? -1 : 1);
}

export type ProbFlag = "second" | "over";

export interface Check { flags: ProbFlag[]; countsToward: number;
  /** True when a period starts before the first rule pack (2022-02-02):
   * the engine does not compute it, so that period is not checked. */
  notChecked: boolean }

/** The engine's check over a person's periods, each against those
 * before it. */
export function checkPeriods(ps: readonly Period[], asOf: string): Check {
  const flags = new Set<ProbFlag>();
  let notChecked = false;
  ps.forEach((p, i) => {
    const r = checkProbationOnce({ priorProbations: ps.slice(0, i),
      proposedStartDate: p.startDate, proposedMonths: p.months }).value;
    if (!r.computed) {
      notChecked = true;
      return;
    }
    if (r.flags.includes("second-probation-same-employer")) {
      flags.add("second");
    }
    if (r.flags.includes("over-maximum-months")) flags.add("over");
  });
  const all = ps.length === 0 ? 0 : checkProbationOnce({
    priorProbations: ps, proposedStartDate: asOf, proposedMonths: 1 })
    .value.priorCountsTowardService;
  return { flags: [...flags], countsToward: all, notChecked };
}

export type ProbWhy = "bad-person" | "bad-date" | "bad-months" |
  "second" | "over" | "need-note";

/**
 * Why a probation cannot be recorded, or null. A second probation
 * with the same employer is refused unless HR records the other
 * employer or separate company, with a note (DL 33 Art 9(2)).
 */
export function whyNotProbation(p: { empId: string; start: string;
  months: number; otherEntity: boolean; note: string },
prior: readonly Period[]): ProbWhy | null {
  if (p.empId === "") return "bad-person";
  if (!ISO.test(p.start)) return "bad-date";
  if (!Number.isInteger(p.months) || p.months < 1 || p.months > 120) {
    return "bad-months";
  }
  if (p.otherEntity && p.note.trim() === "") return "need-note";
  const r = checkProbationOnce({
    priorProbations: p.otherEntity ? [] : prior,
    proposedStartDate: p.start, proposedMonths: p.months }).value;
  // A start before the first rule pack cannot be checked: it is
  // recorded and shown as not checked, never refused or a crash.
  if (!r.computed) return null;
  if (r.flags.includes("over-maximum-months")) return "over";
  if (r.flags.includes("second-probation-same-employer")) return "second";
  return null;
}
