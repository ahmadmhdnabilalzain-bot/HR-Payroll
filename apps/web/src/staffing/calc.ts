import {
  addDays,
  staffingCheck,
  staffingWouldBreach,
  type StaffingDay,
  type StaffingFlag,
  type StaffingMinimum,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { buildView } from "../shifts/model";
import { personFor, requestRows, type RequestRow } from "../demo/time-off";
import { staffingSettingOf, type MinimumRow } from "./state";

/**
 * The staffing check on the demo's own leave and roster: it builds the
 * days and hands them to the engine's `staffingCheck`, the same function
 * the server route calls. Pure; the date comes in, never a clock.
 */

/** Who may read the screen. */
export const mayReadStaffing = (role: Role): boolean =>
  role === "hr" || role === "gm" || role === "manager";

const isWeekend = (iso: string): boolean => {
  const [y, m, d] = iso.split("-").map(Number);
  const w = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1)).getUTCDay();
  return w === 0 || w === 6;
};

/** Every date of a "YYYY-MM" month. */
export function monthDates(ym: string): string[] {
  const out: string[] = [];
  for (let d = `${ym}-01`; d.startsWith(ym); d = addDays(d, 1)) out.push(d);
  return out;
}

export const shiftMonth = (ym: string, by: number): string => {
  const n = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + by;
  return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, "0")}`;
};

/** The minimums as the engine reads them. */
export const toEngineMinimums = (rows: readonly MinimumRow[])
  : StaffingMinimum[] => rows.map((r) => ({ departmentId: r.departmentId,
  roleId: r.roleKey, shiftId: null, min: r.min }));

/** A booked full day: a one-day, half-day request is not one. */
const fullDay = (r: RequestRow): boolean =>
  !(r.startDate === r.endDate && r.halves === 1);

/**
 * One department-day for each department and date in [from, to]. At
 * work means: a shift in the roster when the roster covers the date,
 * else a working day (not a weekend or a holiday). On leave means
 * booked, full-day leave.
 */
export function staffingDays(d: DemoData, s: DemoState, from: string,
  to: string, only?: ReadonlySet<string>): StaffingDay[] {
  const people = d.people.people();
  const leave = requestRows(d, s).filter((r) => r.state === "booked" &&
    fullDay(r));
  const roster = new Map<string, { kind: string; shiftId: string | null;
    away: boolean }>();
  const rows = buildView(d, s.shifts).rows;
  for (const row of rows) {
    for (const c of row.cells) {
      roster.set(`${row.employeeId}|${c.date}`, { kind: c.kind,
        shiftId: c.shiftId, away: c.kind === "leave" && !c.pending ||
          c.onLeave && !c.pending });
    }
  }
  const covered = new Set(rows.flatMap((r) => r.cells.map((c) => c.date)));
  const depts = [...new Set(people.map((p) => p.departmentId))].sort()
    .filter((x) => only === undefined || only.has(x));
  const out: StaffingDay[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const free = !isWeekend(date) && d.people.holidayOn(date) === null;
    const off = new Set(leave.filter((r) => r.startDate <= date &&
      date <= r.endDate).map((r) => r.employeeId));
    for (const dep of depts) {
      const here = people.filter((p) => p.departmentId === dep &&
        p.joinedOn <= date && (p.leftOn === null || p.leftOn >= date));
      const rostered = here.flatMap((p) => {
        const c = roster.get(`${p.id}|${date}`);
        const at = covered.has(date) && c !== undefined
          ? c.kind === "shift" || c.kind === "leave" : free;
        return at ? [{ id: p.id, roleId: p.role.en,
          shiftId: c?.shiftId ?? null }] : [];
      });
      out.push({ date, departmentId: dep, headcount: here.length,
        rostered, onLeave: rostered.filter((p) => off.has(p.id) ||
          roster.get(`${p.id}|${date}`)?.away === true)
          .map((p) => p.id) });
    }
  }
  return out;
}

/** The departments a role may read: HR and the GM all, a manager the
 * manager's own, the others none. */
export function scopeOf(d: DemoData, s: Pick<DemoState, "role">)
  : ReadonlySet<string> | null {
  if (s.role === "hr" || s.role === "gm") {
    return new Set(d.people.departments().map((x) => x.id));
  }
  if (s.role !== "manager") return null;
  const mine = d.people.person(personFor(d, "manager"))?.departmentId;
  return new Set(mine === undefined ? [] : [mine]);
}

/** Days below a minimum in one month, newest rules, for this viewer. */
export function staffingFlagsFor(d: DemoData, s: DemoState, ym: string)
  : StaffingFlag[] {
  const set = staffingSettingOf(s);
  const scope = scopeOf(d, s);
  if (!set.enabled || scope === null) return [];
  const dates = monthDates(ym);
  return staffingCheck(staffingDays(d, s, dates[0]!, dates.at(-1)!, scope),
    toEngineMinimums(set.minimums));
}

export interface LeaveAsk { employeeId: string; startDate: string;
  endDate: string }

/**
 * The port for the leave request sheet: the days a request would take a
 * department below a minimum (empty while the check is off). A warning,
 * never a refusal. `d` is the demo data (there is no global one).
 */
export function staffingBreachFor(s: DemoState, request: LeaveAsk,
  d: DemoData): StaffingFlag[] {
  const set = staffingSettingOf(s);
  const who = d.people.person(request.employeeId);
  if (!set.enabled || who === null) return [];
  const dates: string[] = [];
  for (let x = request.startDate; x <= request.endDate; x = addDays(x, 1)) {
    dates.push(x);
  }
  const days = staffingDays(d, s, request.startDate, request.endDate,
    new Set([who.departmentId]));
  return staffingWouldBreach(days, toEngineMinimums(set.minimums),
    { employeeId: request.employeeId, dates });
}
