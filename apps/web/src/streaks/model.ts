import {
  leaderboard,
  streakOf,
  type BoardEntry,
  type BoardRow,
  type DayMark,
} from "@payroll/time-client/streaks";
import { monthOf, type MonthDay } from "../clock/month";
import type { TimeData } from "../demo/data/time-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";

/** Who may open the team leaderboard page: HR, the General manager and
 * a manager (for their own team). Employees and IT do not. */
export const BOARD_ROLES: readonly Role[] = ["hr", "gm", "manager"];
export const mayOpenBoard = (r: Role): boolean => BOARD_ROLES.includes(r);

/**
 * One day in the marks. On time (present) is true; late and absent are
 * false; leave, holidays, rest days, days with no record and days not
 * yet reached are null, so they are skipped. Days after today are left
 * out altogether.
 */
export function marksOf(days: readonly MonthDay[], today: string): DayMark[] {
  return days.filter((x) => x.date <= today).map((x) => ({
    date: x.date,
    onTime: x.mark === "present" ? true
      : x.mark === "late" || x.mark === "absent" ? false : null,
  }));
}

/** The people whose streaks count for this viewer. HR and the General
 * manager: everyone on file. A manager: their own team. An employee: the
 * people who share their manager (so they see their own place). */
export function teamOf(d: DemoData, s: DemoState, me: string): string[] {
  if (s.role === "hr" || s.role === "gm") {
    return d.people.people().filter((p) => p.status !== "left")
      .map((p) => p.id);
  }
  const lead = s.role === "manager" ? me : d.people.approverOf(me);
  const reports = d.team.directReports(lead).map((p) => p.employeeId);
  return [...new Set([me, ...reports])];
}

export interface TeamStreak {
  id: string;
  name: string;
  marks: DayMark[];
  current: number;
  best: number;
  working: number;
}

/** Each team member's marks for the month up to today, with the streak
 * figures worked out from those marks. */
export function streaksOf(d: DemoData, s: DemoState, t: TimeData,
  ids: readonly string[], month: string, today: string): TeamStreak[] {
  return ids.map((id) => {
    const marks = marksOf(monthOf(d, s, t, id, month), today);
    const sum = streakOf(marks);
    return { id, name: d.people.person(id)?.name.en ?? id, marks,
      current: sum.current, best: sum.best, working: sum.working };
  });
}

/** The team list: people with a streak of one day or more, ranked. */
export function boardOf(rows: readonly TeamStreak[]): BoardRow[] {
  const entries: BoardEntry[] = rows.map((r) => ({ id: r.id,
    name: r.name, current: r.current }));
  return leaderboard(entries);
}

/** The person's place on the list, or null when they are not on it. */
export function placeOf(rows: readonly TeamStreak[], id: string)
  : { rank: number; n: number } | null {
  const board = boardOf(rows);
  const mine = board.find((r) => r.id === id);
  return mine === undefined ? null : { rank: mine.rank, n: board.length };
}

