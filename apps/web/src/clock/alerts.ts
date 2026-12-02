import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import {
  alertId,
  dayView,
  mayReadClock,
  todayOf,
  type ClockAlert,
} from "./model";
import { teamStatuses, type TeamMember } from "./team-status";

/**
 * Who has a clock alert today. Late and missing take each person's status
 * from clock/team-status.ts, the one attendance definition, so an alert can
 * never contradict the Home, Attendance and Team summaries: a late alert
 * means the status is late, a missing alert means it is absent (the day has
 * ended, or the register says so). Leave and a day not yet over are
 * therefore never alerted. Away and gap (photo or place missing) are HR's
 * and the General manager's exceptions, read from the day's events.
 */
export function alertsToday(d: DemoData, s: DemoState,
  people: readonly string[]): ClockAlert[] {
  if (!mayReadClock(s.role)) return [];
  const date = todayOf(d);
  const byId = new Map<string, TeamMember>(teamStatuses(d, s, people, date)
    .map((m) => [m.id, m]));
  const out: ClockAlert[] = [];
  for (const id of people) {
    const m = byId.get(id);
    if (m?.status === "late") out.push({ id: alertId("late", id, date),
      kind: "late", employeeId: id, date, detail: `In at ${m.clockIn ??
        ""}, ${m.lateMinutes} minutes after the shift start.` });
    if (m?.status === "absent") out.push({ id: alertId("missing", id,
      date), kind: "missing", employeeId: id, date,
    detail: "No attendance logged yet, and no leave booked." });
    if (s.role !== "hr" && s.role !== "gm") continue;
    const evs = dayView(d, s, id, date, true).events;
    if (evs.some((e) => e.away)) out.push({ id: alertId("away", id, date),
      kind: "away", employeeId: id, date,
      detail: "Attendance logged away from a site, with a reason." });
    if (evs.some((e) => e.gaps.length > 0)) out.push({ id: alertId("gap",
      id, date), kind: "gap", employeeId: id, date,
    detail: "A wanted photo or place is missing, with a reason." });
  }
  return out;
}
