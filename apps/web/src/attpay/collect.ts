import type { AttendanceDayIn } from "@payroll/engine";
import { standardMinutesOn } from "../absence/classify";
import { isWorkingDay } from "../absence/rules";
import { dayView } from "../clock/model";
import { peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { shortDaysOf } from "../hrflags/flags";
import { shortKey } from "../hrflags/state";

/**
 * The attendance days the pay run may read, per person (24bj point 5:
 * the pay computation reads the attendance records). Pure; no clock.
 *
 * - Short days are the ones HR sees flagged (`hrflags/flags.ts`,
 *   `shortDaysOf`), so leave, a recorded absence, a half day and a day
 *   HR marked justified never cost pay. A day under the half-day
 *   minimum is an absence, with its own policy: it is left out here.
 * - Extra days are completed days above the standard, from the app's
 *   own log (it replaces the seeded day) or the device records. The
 *   engine takes off what approved overtime already pays.
 */
export function attendanceDaysOf(d: DemoData, s: DemoState)
  : Map<string, AttendanceDayIn[]> {
  const out = new Map<string, AttendanceDayIn[]>();
  const add = (id: string, x: AttendanceDayIn): void => {
    out.set(id, [...(out.get(id) ?? []), x]);
  };
  for (const [id, rows] of shortDaysOf(d, s)) {
    for (const r of rows) {
      if (r.cls !== "below") continue;
      add(id, { date: r.date, worked: r.worked, standard: r.standard,
        paidOvertime: 0, excused: false });
    }
  }
  const extra = (id: string, date: string, worked: number): void => {
    const p = d.people.person(id);
    if (p === null || p.status === "left" || !isWorkingDay(date)) return;
    const standard = standardMinutesOn(d, s, date);
    if (worked > standard) add(id, { date, worked, standard,
      paidOvertime: 0, excused: false });
  };
  const live = new Set<string>();
  for (const e of s.clockEvents) {
    if (!e.undone) live.add(shortKey(e.employeeId, e.date));
  }
  for (const k of live) {
    const [id = "", date = ""] = k.split("|");
    const v = dayView(d, s, id, date);
    if (v.phase === "done") extra(id, date, v.worked);
  }
  const t = peekTime();
  for (const x of t?.days ?? []) {
    if (x.state === "present" &&
      !live.has(shortKey(x.employeeId, x.date))) {
      extra(x.employeeId, x.date, x.workedMinutes);
    }
  }
  for (const rows of out.values()) rows.sort((a, b) =>
    a.date.localeCompare(b.date));
  return out;
}
