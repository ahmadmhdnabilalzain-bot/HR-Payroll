import { teamOn, type TeamStatus } from "../../clock/team-status";
import { en } from "../../i18n/en";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";

/** One of the manager's people, as the Home cards show them. */
export interface HomeTeamRow {
  employeeId: string;
  name: string;
  title: string;
  status: TeamStatus;
  /** "HH:MM" of the first clock-in, or null. */
  clockIn: string | null;
}

/**
 * The manager's direct reports today. The membership and each status
 * come from the one team definition (clock/team-status.ts); the seed
 * gives only the names and titles.
 */
export function teamTodayRows(d: DemoData, s: DemoState): HomeTeamRow[] {
  const manager = personFor(d, "manager");
  const seed = d.home.teamToday(manager);
  return teamOn(d, s, manager).map((m) => {
    const r = seed.find((x) => x.employeeId === m.id);
    return { employeeId: m.id, name: r?.name ?? m.id, title: r?.title ?? "",
      status: m.status, clockIn: m.clockIn };
  });
}

/** The status in English, as the board tiles say it (the same words the
 * Arabic screens take from the catalogue). */
export function teamWordEn(r: HomeTeamRow): string {
  const c = en.swOkrOps;
  if (r.status === "in") return c.opsTeamInAt.replace("{time}",
    r.clockIn ?? "");
  if (r.status === "late") return c.opsTeamLateAt.replace("{time}",
    r.clockIn ?? "");
  return { "on-leave": c.opsPresLeave, "not-recorded": c.opsPresNotYet,
    absent: c.opsPresAbsent, in: c.opsPresIn, late: c.opsPresLate }[
    r.status];
}
