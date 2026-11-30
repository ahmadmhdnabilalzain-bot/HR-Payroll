import { noticeServed, type NoticeDayKind, type NoticeServed }
  from "@payroll/engine";
import { isWorkingDay } from "../absence/rules";
import type { TimeData } from "../demo/data/time-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { sessionEnds } from "../resign/exits";

/**
 * Notice days served, derived from the records (owner ruling 24cm).
 * Nobody types the count. The notice start and the last working date
 * come from the ending on record (the seeded one, or a resignation
 * accepted in this session); each day between them is read from the
 * attendance record (the same Time data, absence records, leave
 * requests and clock events that the attendance flags read). The engine
 * does the counting (`noticeServed`).
 */
export interface ServedFigures extends NoticeServed {
  /** False when no notice start or last working date is on record. */
  derivable: boolean;
  start: string | null;
  last: string | null;
  /** The first day the attendance record holds anything for, or null. */
  coversFrom: string | null;
}

/** The notice start and last working date on record, or null. */
export function noticeRecordOf(d: DemoData, s: DemoState,
  employeeId: string): { start: string; last: string } | null {
  const e = [...d.moves.endings(), ...sessionEnds(d, s)].find((x) =>
    x.employeeId === employeeId);
  return e === undefined ? null : { start: e.submittedOn.iso,
    last: e.lastWorkingDay.iso };
}

const covers = (r: { startDate: string; endDate: string }, date: string):
  boolean => r.startDate <= date && date <= r.endDate;

/** What the records say of one day of one person. */
export function dayKind(d: DemoData, s: DemoState, t: TimeData,
  employeeId: string, date: string): NoticeDayKind {
  if (!isWorkingDay(date) || d.people.holidayOn(date) !== null) return "off";
  const rec = s.absences.find((r) => !r.voided &&
    r.employeeId === employeeId && covers(r, date));
  if (rec !== undefined) {
    return rec.kind === "unauthorised" || rec.kind === "unpaid"
      ? "absent" : "leave";
  }
  const req = requestRows(d, s).find((r) => r.employeeId === employeeId &&
    r.state === "booked" && covers(r, date));
  if (req !== undefined) {
    return req.leaveTypeId === "lt-unpaid" ? "absent" : "leave";
  }
  if (s.clockEvents.some((e) => e.employeeId === employeeId &&
    e.date === date && !e.undone)) return "worked";
  const row = t.days.find((x) => x.employeeId === employeeId &&
    x.date === date);
  if (row !== undefined) {
    return row.state === "present" ? "worked"
      : row.state === "leave" ? "leave" : "absent";
  }
  const from = coversFrom(t);
  // A working day inside the attendance record with nothing logged is
  // an absence; a day the record does not reach has no absence on it.
  return from !== null && date >= from && date <= t.asOf ? "absent"
    : "no-record";
}

/** The first day the attendance record holds anything for. */
export function coversFrom(t: TimeData): string | null {
  return t.days.reduce<string | null>((m, x) =>
    m === null || x.date < m ? x.date : m, null);
}

/**
 * The notice served for one person against a period, from the records.
 * With no notice dates on record nothing can be derived: the figures
 * say so (`derivable` false, nothing served) and the caller shows "not
 * derived" and works out no allowance.
 */
export function servedFor(d: DemoData, s: DemoState, t: TimeData,
  employeeId: string, period: number): ServedFigures {
  const rec = noticeRecordOf(d, s, employeeId);
  const from = coversFrom(t);
  if (rec === null) {
    return { period, elapsed: 0, served: 0, shortfall: period,
      counts: { worked: 0, leave: 0, off: 0, absent: 0, "no-record": 0 },
      derivable: false, start: null, last: null, coversFrom: from };
  }
  const n = noticeServed({ start: rec.start, lastWorking: rec.last, period,
    kindOf: (date) => dayKind(d, s, t, employeeId, date) });
  return { ...n, derivable: true, start: rec.start, last: rec.last,
    coversFrom: from };
}
