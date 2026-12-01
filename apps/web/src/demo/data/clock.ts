import {
  AWAY_REASONS,
  CLOCK_POLICY,
  clockDaySheet,
  clockNotice,
  clockOvertime,
  clockPlaces,
  clockShift,
  FIX_REASONS,
  GAP_REASONS,
  NOTICE_QUESTIONS,
  NOTICE_REVIEW,
  NOTICE_VERSION,
  runFor,
  startsNotIn,
  type DemoCompany,
} from "@payroll/demo-data";
import type { ClockData } from "./clock-types";

/** The attendance-logging view of the company, from the package. */
export function adaptClock(c: DemoCompany): ClockData {
  const emp = (id: string) => c.employees.find((e) => e.id === id);
  return {
    places: clockPlaces(),
    graceMinutes: CLOCK_POLICY.graceMinutes,
    undoSeconds: CLOCK_POLICY.undoSeconds,
    demoStart: CLOCK_POLICY.demoStart,
    defaultMode: CLOCK_POLICY.defaultMode,
    retentionChoices: [...CLOCK_POLICY.retentionChoices],
    defaultRetentionDays: CLOCK_POLICY.defaultRetentionDays,
    awayReasons: AWAY_REASONS, gapReasons: GAP_REASONS,
    fixReasons: FIX_REASONS, noticeVersion: NOTICE_VERSION,
    noticeReview: NOTICE_REVIEW, questions: NOTICE_QUESTIONS,
    notice: (days, mode) => clockNotice(c.company.name, days, mode),
    shift: (id, date) => clockShift(c, id, date),
    attendance: (id, date) => {
      const day = c.attendance.find((a) => a.employeeId === id &&
        a.date === date);
      if (day === undefined) return null;
      return { state: day.status, clockIn: day.clockIn === null ? null
        : day.clockIn.slice(11, 16) };
    },
    startsNotIn: (id) => {
      const e = emp(id);
      return e !== undefined && startsNotIn(e);
    },
    daySheet: (id, date, spans, open) =>
      clockDaySheet(c, id, date, spans, open),
    overtime: clockOvertime, runFor: (d) => runFor(d),
  };
}
