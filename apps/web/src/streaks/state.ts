import type { Role } from "../demo/state";

/**
 * Attendance streaks and badges: two company switches, both off by
 * default. `streakOn` shows each person their own streak and badges on
 * their attendance page. `boardOn` adds the team leaderboard, and only
 * means anything while `streakOn` is on. Neither switch touches pay or
 * any figure in the attendance record; the streak is worked out from
 * the marks each time, never stored.
 */
export interface StreakSlice {
  streakOn: boolean;
  boardOn: boolean;
}

export const STREAK_INITIAL: StreakSlice = { streakOn: false,
  boardOn: false };

export type StreakAction =
  | { type: "streak-view"; on: boolean; by: string }
  | { type: "streak-board"; on: boolean; by: string };

/** Who may change the switches: HR and the General manager, with the
 * demo not read-only. Everyone else reads the setting. */
export const maySwitch = (s: { role: Role; readOnly: boolean }): boolean =>
  !s.readOnly && (s.role === "hr" || s.role === "gm");

export function reduceStreaks<S extends StreakSlice & { role: Role;
  readOnly: boolean }>(s: S, a: StreakAction): S {
  if (!maySwitch(s)) return s;
  switch (a.type) {
    case "streak-view": return { ...s, streakOn: a.on };
    case "streak-board": return { ...s, boardOn: a.on };
  }
}
