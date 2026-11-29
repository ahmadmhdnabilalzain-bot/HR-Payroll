import { fils, type Fils } from "@payroll/engine";
import {
  tickerEmployedOn,
  tickerEvents,
  tickerOn,
  type DemoCompany,
  type TickerEvent,
} from "../data";
import { addDaysIso, isOffice, type Viewer } from "../ctx";

export const IDEA = "desk-asof";

/** How far ahead the scrubber goes. */
export const AHEAD_DAYS = 365;

/** HR and the General manager read pay-like figures; nobody else. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export interface DeptCount { departmentId: string; name: string;
  count: number }

export interface Snapshot {
  date: string;
  direction: "past" | "today" | "future";
  headcount: number;
  byDept: DeptCount[];
  /** People who joined after the date and by today (a past date). */
  joinedSince: string[];
  /** People who had left by today but were in on the date. */
  leftSince: string[];
  /** Today's monthly basic pay of the people employed on the date. */
  basicBill: Fils;
  /** The engine's end-of-service entitlement for them on the date, or
   * null: for a coming date nothing is projected, and where the engine
   * has no rules for a past date there is none to show. */
  entitlement: Fils | null;
  /** Unused leave valued on the date, or null likewise. */
  leaveValue: Fils | null;
  /** Why the two figures are missing, or null when they are shown. */
  missing: "future" | "no-rules" | null;
  /** Dated events between today and a future date. */
  events: TickerEvent[];
}

/** The earliest date worth scrubbing to: the first joining date. */
export const earliestOf = (co: DemoCompany): string =>
  co.employees.map((e) => e.joiningDate).sort()[0] ?? co.asOf;

export const latestOf = (today: string): string =>
  addDaysIso(today, AHEAD_DAYS);

/** The company as it stood, or will stand, on one date. Headcount is
 * from the staff list's joining and leaving dates. The engine's figures
 * are shown for today and the past only: nothing is projected for a
 * coming date (LEDGER 24l, register IP05). Pay uses each person's rate
 * on file today, because past rates are not held (said on the page). A
 * date outside the range is clamped to it. */
export function snapshotOf(co: DemoCompany, today: string, asked: string,
  deptName: (id: string) => string = (id) => id): Snapshot {
  const date = asked < earliestOf(co) ? earliestOf(co)
    : asked > latestOf(today) ? latestOf(today) : asked;
  const inOn = (e: DemoCompany["employees"][number], d: string): boolean =>
    tickerEmployedOn(e, d);
  const here = co.employees.filter((e) => inOn(e, date));
  const direction = date < today ? "past" : date > today ? "future"
    : "today";
  let day: ReturnType<typeof tickerOn> | null = null;
  if (direction !== "future") {
    try {
      day = tickerOn(co, date, null);
    } catch {
      day = null; // the engine has no rule pack for this date
    }
  }
  const byDept = [...new Set(here.map((e) => e.departmentId))].sort()
    .map((id): DeptCount => ({ departmentId: id, name: deptName(id),
      count: here.filter((e) => e.departmentId === id).length }));
  return { date, direction, headcount: here.length, byDept,
    joinedSince: direction !== "past" ? [] : co.employees.filter((e) =>
      e.joiningDate > date && e.joiningDate <= today).map((e) =>
      e.fullName),
    leftSince: direction !== "past" ? [] : here.filter((e) =>
      !inOn(e, today)).map((e) => e.fullName),
    basicBill: fils(here.reduce((n, e) => n + BigInt(e.basicMonthly), 0n)),
    entitlement: day === null ? null : day.entitlementTotal,
    leaveValue: day === null ? null : day.leaveTotal,
    missing: direction === "future" ? "future"
      : day === null ? "no-rules" : null,
    events: direction === "future" ? tickerEvents(co, today, date, [])
      : [] };
}

/** Days from today to the date, for the slider (negative is the past). */
export const offsetOf = (today: string, date: string): number =>
  Math.round((Date.parse(`${date}T00:00:00Z`) -
    Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
