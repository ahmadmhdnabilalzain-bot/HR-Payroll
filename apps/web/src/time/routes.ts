import type { Role } from "../demo/state";

/**
 * Who may open each Time page: `#/time-off/<slug>`. The registry and
 * the router read this one list, so a deep link after a role switch
 * is turned away the same way the panel hides the area.
 */
export const HR_GM: readonly Role[] = ["hr", "gm"];
export const TEAM: readonly Role[] = ["hr", "gm", "manager"];
/** HR only: the work sites and their geofence rules (spec C5). */
export const HR_ONLY: readonly Role[] = ["hr"];
/** Managers only: review of outside clock-ins, their own team. */
export const MANAGER_ONLY: readonly Role[] = ["manager"];
/**
 * Attendance as the clocks record it: the IT manager runs the clock
 * feeds (map section 1 gives IT the Time word). No pay is on these.
 */
export const WATCH: readonly Role[] = [...TEAM, "it"];

export const SLUG_ROLES: Record<string, readonly Role[]> = {
  attendance: WATCH, register: WATCH, against: TEAM, punches: HR_GM,
  overtime: TEAM, roster: TEAM, plan: HR_GM, balances: TEAM,
  // Operations (bb4): stable routes, see apps/web/DEMO.md.
  today: WATCH, "team-today": TEAM, schedules: TEAM, tasks: TEAM,
  // Shifts and branch pay (docs/specs/2026-11-29-shifts-branches.md).
  shifts: TEAM,
  "clock-log": TEAM,
  "work-sites": HR_ONLY,
  "geofence-review": MANAGER_ONLY,
};
