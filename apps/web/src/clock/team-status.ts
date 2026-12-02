import type { DemoData } from "../demo/data/types";
import { hhmmOf, minuteOf } from "../demo/clock-state";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { dayView, mayReadClock, todayOf } from "./model";

/**
 * The one definition of a team's attendance for a day. The Home card,
 * Attendance today and Team today all read it, so their counts and
 * names agree. The attendance log (clock events) and the seeded
 * register are both read; neither is edited.
 *
 * A status is decided in this order:
 *  - In or Late: a clock-in exists for the day (a clock event, else the
 *    register). Late is more than the clock's grace (`graceMinutes`,
 *    15) after the shift start. No shift that day means never late.
 *  - On leave: booked leave covers the day, or the register says leave.
 *  - Absent: the register marks the day absent-unpaid, or the day has
 *    ended with no clock-in and no leave. A day ends at the shift end
 *    (or on a past date). A night shift that ends after midnight is not
 *    treated as ended on its own date.
 *  - Not recorded: no clock-in yet, and the day is not over.
 */

export type TeamStatus = "in" | "late" | "on-leave" | "not-recorded" |
  "absent";

/** Counted as in the office: a clock-in exists (late is part of in). */
export const isInOffice = (x: TeamStatus): boolean => x === "in" ||
  x === "late";

export interface TeamMember {
  id: string;
  status: TeamStatus;
  /** "HH:MM" of the first clock-in, or null when there is none. */
  clockIn: string | null;
  /** Minutes after the shift start (0 when on time or no shift). */
  lateMinutes: number;
}

export interface TeamCounts {
  /** Everyone counted. */
  total: number;
  /** In or late: a clock-in exists. Late is part of in. */
  in: number;
  late: number;
  onLeave: number;
  notRecorded: number;
  absent: number;
}

/** A manager's direct reports, by id (the manager is not one). */
export function directReportIds(d: DemoData, managerId: string): string[] {
  return d.people.people().filter((p) => p.approverId === managerId &&
    p.id !== managerId).map((p) => p.id).sort();
}

/** Each of the given people's status on a day (today by default). People
 * not employed that day are left out. */
export function teamStatuses(d: DemoData, s: DemoState,
  ids: readonly string[], date: string = todayOf(d)): TeamMember[] {
  const booked = requestRows(d, s).filter((r) => r.state === "booked");
  return ids.filter((id) => employedOn(d, id, date)).map((id) =>
    memberOn(d, s, id, date, booked));
}

/** A manager's direct reports, with each one's status on the day. */
export function teamOn(d: DemoData, s: DemoState, managerId: string,
  date: string = todayOf(d)): TeamMember[] {
  return teamStatuses(d, s, directReportIds(d, managerId), date);
}

/** The counts a team summary shows, from its members. */
export function countsOf(rows: readonly TeamMember[]): TeamCounts {
  const n = (x: TeamStatus) => rows.filter((r) => r.status === x).length;
  const late = n("late");
  return { total: rows.length, in: rows.filter((r) => isInOffice(r.status))
    .length, late,
    onLeave: n("on-leave"), notRecorded: n("not-recorded"),
    absent: n("absent") };
}

function memberOn(d: DemoData, s: DemoState, id: string, date: string,
  booked: ReturnType<typeof requestRows>): TeamMember {
  const record = d.clock.attendance(id, date);
  const shift = d.clock.shift(id, date);
  const working = shift?.working === true;
  // The clock's own rows count only for a role that may read the clock.
  const live = mayReadClock(s.role)
    ? dayView(d, s, id, date, true).inMinute : null;
  const inMinute = live ?? (record?.clockIn == null ? null
    : minuteOf(record.clockIn));
  if (inMinute !== null) {
    const lateMinutes = working ? Math.max(0, inMinute - shift.start) : 0;
    return { id, status: lateMinutes > d.clock.graceMinutes ? "late"
      : "in", clockIn: hhmmOf(inMinute), lateMinutes };
  }
  const leave = record?.state === "leave" || booked.some((r) =>
    r.employeeId === id && r.startDate <= date && date <= r.endDate);
  const status: TeamStatus = leave ? "on-leave"
    : record?.state === "absent-unpaid" || dayEnded(d, s, date, shift)
      ? "absent" : "not-recorded";
  return { id, status, clockIn: null, lateMinutes: 0 };
}

/** Someone who has joined and not left by the day (leavers and people
 * not yet joined are not on the team that day). */
function employedOn(d: DemoData, id: string, date: string): boolean {
  const p = d.people.person(id);
  return p != null && p.joinedOn <= date && (p.leftOn === null ||
    p.leftOn >= date);
}

/** Whether the day is over: a past date, or today past the shift end. */
function dayEnded(d: DemoData, s: DemoState, date: string,
  shift: ReturnType<DemoData["clock"]["shift"]>): boolean {
  const today = todayOf(d);
  if (date < today) return true;
  if (date > today || shift === null || !shift.working) return false;
  return shift.end > shift.start && minuteOf(s.clockNow) >= shift.end;
}
