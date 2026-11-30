import {
  partleaveBalanceEffect,
  partleaveCheck,
  partleavePayEffect,
  partleaveWindow,
  type Fils,
  type PartleaveCheck,
  type PartleaveKind,
} from "@payroll/engine";
import { standardMinutesOn } from "../absence/classify";
import { balancesOf } from "../absence/rules";
import { dayView } from "../clock/model";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor, requestRows } from "../demo/time-off";
import { basicOfCompany } from "../desk/bonus/basic";
import {
  DAY_START,
  isLive,
  partSettingOf,
  type PartContext,
  type PartLeaveType,
  type PartRequest,
} from "./state";

/** The days the demo's unpaid-hours rule divides the monthly basic
 * by: a convention of the demo, shown on the explain drawer. */
export const PAY_DIVISOR = 30;

export const isOn = (s: Pick<DemoState, "partSettings">): boolean =>
  partSettingOf(s).enabled;

/** Minutes worked on a date, from the clock or the seeded Time data;
 * 0 for a day that has not happened. */
export function workedOn(d: DemoData, s: DemoState, id: string,
  date: string): number {
  if (date > d.people.asOf) return 0;
  const live = s.clockEvents.some((e) => !e.undone &&
    e.employeeId === id && e.date === date);
  if (live) {
    const v = dayView(d, s, id, date);
    return v.phase === "done" ? v.worked : 0;
  }
  const t = peekTime();
  const row = t?.days.find((x) => x.employeeId === id && x.date === date
    && x.state === "present");
  return row?.workedMinutes ?? 0;
}

/** What the rules need to know about one person on one date. */
export function contextOf(d: DemoData, s: DemoState, id: string,
  date: string): PartContext {
  const whole = requestRows(d, s).some((r) => r.employeeId === id &&
    (r.state === "booked" || r.state === "waiting") &&
    r.startDate <= date && date <= r.endDate) ||
    s.absences.some((r) => !r.voided && r.employeeId === id &&
      r.startDate <= date && date <= r.endDate);
  return { standard: standardMinutesOn(d, s, date),
    wholeDayLeave: whole, worked: workedOn(d, s, id, date) };
}

export interface Draft {
  employeeId: string;
  date: string;
  kind: PartleaveKind;
  from: number | null;
  to: number | null;
  leaveType: PartLeaveType;
}

/** The check of a draft, the same rules the reducer applies. */
export function checkDraft(d: DemoData, s: DemoState, x: Draft):
  PartleaveCheck & { ctx: PartContext } {
  const ctx = contextOf(d, s, x.employeeId, x.date);
  const set = partSettingOf(s);
  const others = s.partRequests.filter((r) => isLive(r) &&
    r.employeeId === x.employeeId && r.date === x.date).flatMap((r) => {
    const window = partleaveWindow({ kind: r.kind, from: r.from,
      to: r.to }, r.standard, DAY_START);
    return window === null ? [] : [{ window, minutes: r.minutes }];
  });
  const c = partleaveCheck({ span: x, standard: ctx.standard,
    dayStart: DAY_START, minMinutes: set.minMinutes,
    hoursAllowed: set.hoursAllowed, wholeDayLeave: ctx.wholeDayLeave,
    others, worked: ctx.worked });
  return { ...c, ctx };
}

/** Annual balance left, in thousandths of a day; null when none. */
export function annualLeftMilli(d: DemoData, s: DemoState, id: string):
  number | null {
  const row = balancesOf(d, s, id).find((b) => b.kind === "annual");
  const left = row?.balance.remainingDays ?? null;
  const others = s.partRequests.filter((r) => r.employeeId === id &&
    r.leaveType === "annual" && (r.status === "raised" ||
      r.status === "signed-off")).reduce((n, r) => n + r.minutes /
      r.standard, 0);
  return left === null ? null : Math.round((left - others) * 1000);
}

/** The port for later wiring into the real balance engine: the days
 * of annual (or unpaid) leave the person's BOOKED part-day requests
 * take, in thousandths of a day. Nothing here edits a balance. */
export function partleaveDaysTaken(s: Pick<DemoState, "partRequests">,
  employeeId: string, kind: PartLeaveType): number {
  return s.partRequests.filter((r) => r.employeeId === employeeId &&
    r.leaveType === kind && r.status === "booked")
    .reduce((n, r) => n + partleaveBalanceEffect(r.minutes, r.standard,
      null).milliDays, 0);
}

export const effectOf = (r: Pick<PartRequest, "minutes" | "standard">,
  left: number | null) => partleaveBalanceEffect(r.minutes, r.standard,
  left);

/** The unpaid-hours pay effect of one request, in fils; null when it
 * is annual leave or the person's basic is not known. */
export function payEffectOf(r: Pick<PartRequest, "leaveType" |
  "employeeId" | "minutes" | "standard">): Fils | null {
  if (r.leaveType !== "unpaid") return null;
  const basic = basicOfCompany(r.employeeId);
  return basic === null ? null : partleavePayEffect(r.minutes,
    r.standard, basic as Fils, PAY_DIVISOR);
}

/** Who sees which requests: a person their own, a manager their team
 * and their own, HR and the General manager all. IT none. */
export function visibleRequests(d: DemoData, s: DemoState):
  PartRequest[] {
  if (s.role === "it") return [];
  const me = personFor(d, s.role);
  const team = (id: string): boolean => id === me ||
    d.people.person(id)?.approverId === me;
  const all = s.partRequests;
  const rows = s.role === "hr" || s.role === "gm" ? all
    : s.role === "manager" ? all.filter((r) => team(r.employeeId))
      : all.filter((r) => r.employeeId === me);
  return [...rows].sort((a, b) => b.date.localeCompare(a.date) ||
    b.id.localeCompare(a.id));
}

/** The manager's queue: raised requests of the team (HR and the GM
 * see all). The person never signs off their own. */
export function signOffQueue(d: DemoData, s: DemoState): PartRequest[] {
  const me = personFor(d, s.role);
  return visibleRequests(d, s).filter((r) => r.status === "raised" &&
    r.employeeId !== me);
}

/** HR's booking queue: signed-off requests. */
export function bookQueue(d: DemoData, s: DemoState): PartRequest[] {
  return s.role === "hr" ? visibleRequests(d, s).filter((r) =>
    r.status === "signed-off") : [];
}

export const mayRaise = (s: { role: Role; readOnly: boolean }): boolean =>
  !s.readOnly && s.role !== "it";
