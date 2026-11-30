import {
  dayrulesAbsentCentiDays,
  dayrulesAbsentPay,
  dayrulesEvaluate,
  type DayrulesPolicy,
  type DayrulesResult,
  type Fils,
} from "@payroll/engine";
import { isWorkingDay } from "../absence/rules";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { shortKey } from "../hrflags/state";
import { toMinute } from "./clock";

/**
 * One person's month classed from the demo's time data (read only,
 * the way hrflags' `shortDaysOf` reads the hours). Nothing here is
 * written to the store and no clock is read: the month and the date
 * come from the data.
 */
export type MonthState = "worked" | "absent" | "leave";

export interface MonthDay {
  date: string;
  state: MonthState;
  clockIn: string | null;
  clockOut: string | null;
  result: DayrulesResult | null;
  /** An absent working day nobody justified. */
  unjustified: boolean;
}

const covers = (r: { startDate: string; endDate: string }, date: string):
  boolean => r.startDate <= date && date <= r.endDate;

/** The standard day on a date, less the Ramadan cut in the rule pack
 * when the company's Ramadan period covers it (as the absence pages). */
export function standardOn(d: DemoData, s: DemoState,
  p: DayrulesPolicy, date: string): number {
  const r = s.shifts.ramadan;
  const cut = r !== null && date >= r.from && date <= r.to
    ? d.intelOps.ramadanCut(date) : 0;
  return Math.max(0, p.standardMinutes - cut);
}

/** Months (YYYY-MM) with hours on record, newest first. */
export function monthsOf(asOf: string): string[] {
  const t = peekTime();
  if (t === null) return [];
  const set = new Set(t.days.filter((x) => x.date <= asOf)
    .map((x) => x.date.slice(0, 7)));
  return [...set].sort().reverse();
}

/** The working days of one person in a month, classed. */
export function monthOf(d: DemoData, s: DemoState, p: DayrulesPolicy,
  employeeId: string, ym: string): MonthDay[] {
  const t = peekTime();
  if (t === null || d.people.person(employeeId) === null) return [];
  const asked = requestRows(d, s);
  const out: MonthDay[] = [];
  for (const x of t.days) {
    if (x.employeeId !== employeeId || !x.date.startsWith(ym) ||
      x.date > d.people.asOf || !isWorkingDay(x.date)) continue;
    if (x.state === "leave") {
      out.push({ date: x.date, state: "leave", clockIn: null,
        clockOut: null, result: null, unjustified: false });
      continue;
    }
    const absent = x.state === "absent-unpaid";
    const result = dayrulesEvaluate({ dayType: "working",
      inMinute: absent ? null : toMinute(x.clockIn),
      outMinute: absent ? null : toMinute(x.clockOut),
      workedMinutes: absent ? 0 : x.workedMinutes,
      standardMinutes: standardOn(d, s, p, x.date) }, p);
    const note = s.shortNotes[shortKey(employeeId, x.date)];
    const justified = note?.decision?.status === "justified" ||
      s.absences.some((r) => !r.voided && r.employeeId === employeeId &&
        covers(r, x.date)) ||
      asked.some((r) => r.employeeId === employeeId &&
        (r.state === "booked" || r.state === "waiting") &&
        covers(r, x.date));
    out.push({ date: x.date, state: absent ? "absent" : "worked",
      clockIn: x.clockIn, clockOut: x.clockOut, result,
      unjustified: result.cls === "absence" && !justified });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface MonthSummary {
  full: number;
  half: number;
  below: number;
  absence: number;
  leave: number;
  unjustified: number;
  /** Days of pay for the unjustified days, in hundredths of a day. */
  centiDays: number;
}

export function summaryOf(days: readonly MonthDay[], p: DayrulesPolicy):
  MonthSummary {
  const n: MonthSummary = { full: 0, half: 0, below: 0, absence: 0,
    leave: 0, unjustified: 0, centiDays: 0 };
  for (const x of days) {
    if (x.result === null) n.leave += 1;
    else if (x.result.cls === "full") n.full += 1;
    else if (x.result.cls === "half") n.half += 1;
    else if (x.result.cls === "below") n.below += 1;
    else if (x.result.cls === "absence") n.absence += 1;
    if (x.unjustified) n.unjustified += 1;
  }
  n.centiDays = dayrulesAbsentCentiDays(n.unjustified, p);
  return n;
}

/** The pay effect: days of pay at the person's daily rate. */
export const payEffectOf = (d: DemoData, employeeId: string,
  centiDays: number): { rate: Fils; pay: Fils } => {
  const rate = d.files.leave.rate(employeeId);
  return { rate, pay: dayrulesAbsentPay(centiDays, rate) };
};
