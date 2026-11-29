import { flagsFor, spansOf } from "@payroll/time-client/clock";
import { hhmmOf, minuteOf } from "../demo/clock-state";
import type { TimeData } from "../demo/data/time-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "./../demo/state";
import { dayView, todayOf } from "./model";

/** What a day is, in words, for the month grid. */
export type Mark = "present" | "late" | "leave" | "holiday" | "rest" |
  "absent" | "upcoming" | "none";

export const MARK: Record<Mark, [string, string]> = {
  present: ["✓", "Present"], late: ["!", "Late"],
  leave: ["~", "Leave"], holiday: ["★", "Holiday"],
  rest: ["–", "Rest day"], absent: ["✕", "Absent"],
  upcoming: ["", "Upcoming"], none: ["", "No record"] };

export interface MonthDay {
  date: string;
  mark: Mark;
  /** "In 08:02, out 17:10", or "" when nothing was clocked. */
  times: string;
  clockIn: number | null;
  clockOut: number | null;
  /** Minutes worked and scheduled (shift less its break). */
  worked: number;
  scheduled: number;
  lateMinutes: number;
  overtimeMinutes: number;
  detail: string;
}

const mins = (hhmm: string | null): number | null =>
  hhmm === null ? null : minuteOf(hhmm);

const weekdayOf = (iso: string): number =>
  new Date(`${iso}T00:00:00Z`).getUTCDay();

/** Every day of the month for one person: the seeded record, with
 * today taken from the clock events when this person has any. */
export function monthOf(d: DemoData, s: DemoState, t: TimeData,
  me: string, month: string): MonthDay[] {
  const today = todayOf(d);
  const n = new Date(Date.UTC(Number(month.slice(0, 4)),
    Number(month.slice(5, 7)), 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    const sh = d.clock.shift(me, date);
    const sched = sh === null || !sh.working ? 0
      : sh.end - sh.start - sh.breakMinutes;
    const base: MonthDay = { date, mark: "none", times: "", clockIn: null,
      clockOut: null, worked: 0, scheduled: sched, lateMinutes: 0,
      overtimeMinutes: 0, detail: "" };
    const hol = d.people.holidayOn(date);
    const wd = weekdayOf(date);
    if (hol !== null) return { ...base, mark: "holiday", detail: hol };
    if (wd === 0 || wd === 6) return { ...base, mark: "rest" };
    if (date > today) return { ...base, mark: "upcoming" };
    const own = date === today ? dayView(d, s, me, date) : null;
    if (own !== null && own.inMinute !== null) {
      const out = own.outMinute;
      return { ...base, mark: own.flags.lateMinutes > 0 ? "late"
        : "present", clockIn: own.inMinute, clockOut: out,
      worked: own.worked, lateMinutes: own.flags.lateMinutes,
      overtimeMinutes: own.sheet?.overtimeMinutes ?? 0,
      times: `In ${hhmmOf(own.inMinute)}${out === null ? ", still working"
        : `, out ${hhmmOf(out)}`}` };
    }
    const row = t.days.find((x) => x.employeeId === me && x.date === date);
    if (row === undefined) return base;
    if (row.state === "leave") return { ...base, mark: "leave", scheduled: 0 };
    if (row.state === "absent-unpaid") return { ...base, mark: "absent" };
    if (own !== null && d.clock.startsNotIn(me)) {
      const over = sh !== null && minuteOf(s.clockNow) > sh.start +
        d.clock.graceMinutes;
      return { ...base, mark: over ? "absent" : "none",
        detail: "No attendance logged yet." };
    }
    const cin = mins(row.clockIn);
    const cout = mins(row.clockOut);
    const f = flagsFor(sh?.working === true ? sh : null,
      d.clock.graceMinutes, cin, cout);
    return { ...base, mark: f.lateMinutes > 0 ? "late" : "present",
      clockIn: cin, clockOut: cout, worked: row.workedMinutes,
      lateMinutes: f.lateMinutes, overtimeMinutes: row.overtimeMinutes,
      times: `In ${row.clockIn ?? "-"}, out ${row.clockOut ?? "-"}` };
  });
}

/** The engine's day sheet for a seeded or live day (lines for Explain). */
export function sheetFor(d: DemoData, me: string, day: MonthDay) {
  if (day.clockIn === null) return null;
  const spans = day.clockOut === null ? [] : spansOf([
    { kind: "in", minute: day.clockIn }, { kind: "break-start",
      minute: Math.min(720, day.clockOut) }, { kind: "break-end",
      minute: Math.min(780, day.clockOut) }, { kind: "out",
      minute: day.clockOut }]);
  return d.clock.daySheet(me, day.date, spans, day.clockOut === null);
}
