import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import type { SharedTask } from "../demo/tasks-state";
import { isDone } from "../tasks/model";
import { entriesOf } from "../billing/select";
import { CLIENTS } from "../billing/seed";
import type { BillClient } from "../billing/types";
import { requestRows } from "../demo/time-off";
import { activeIn, covers, DAY_MIN, fitOf, hoursAgainstPlan, leaveHalvesOn,
  overdueOf, progressOf, weekCapacity, weekDays, weeksFrom, type DayIn,
  type Fit, type WeekCap } from "./calc";
import { ASSIGNMENTS, PHASES, PROJECTS, TASKS } from "./seed";
import { standing } from "./state";
import type { Assignment, HourEntry, Phase, PlanTask, Project }
  from "./types";

/**
 * What the screens read: the seeded projects and the ones made in the
 * demo together, who may see and act, and the capacity of a person in a
 * week from the shifts roster and the leave signed off. The IT manager
 * sees none of it (planned load is workforce data); HR, the General
 * manager and managers see every project.
 */
export type Acting = Pick<DemoState, "role" | "readOnly">;

export const seesProjects = (role: Role): boolean => role === "hr" ||
  role === "gm" || role === "manager";

/** Make projects, phases, tasks and plans: whoever sees them, unless
 * the seat is read only. */
export const mayPlan = (s: Acting): boolean => seesProjects(s.role) &&
  s.readOnly !== true;

type Made = Pick<DemoState, "prjMade" | "prjStatus">;

/** Every project, with the status the demo gave it. */
export const projectsOf = (s: Made): Project[] =>
  [...s.prjMade, ...PROJECTS].map((p) => ({ ...p,
    status: s.prjStatus[p.id] ?? p.status }));

export const projectOf = (s: Made, id: string): Project | undefined =>
  projectsOf(s).find((p) => p.id === id);

export const phasesOf = (s: Pick<DemoState, "prjPhases">, id: string):
  Phase[] => [...PHASES, ...s.prjPhases].filter((p) => p.projectId === id)
  .sort((a, b) => a.start.localeCompare(b.start));

export const staffOf = (s: Pick<DemoState, "prjStaff" | "prjGone">,
  id: string): Assignment[] => standing(s).filter((a) => a.projectId === id)
  .sort((a, b) => a.personId.localeCompare(b.personId));

/** A task of a project with its done state read from the shared list. */
export interface ProjectTask extends PlanTask { task: SharedTask }

export function tasksOf(s: Pick<DemoState, "tasksMade" | "tasksDone">,
  id: string): ProjectTask[] {
  return [...s.tasksMade, ...TASKS].filter((t) =>
    t.linkedTo?.type === "project" && t.linkedTo.id === id)
    .map((t) => ({ id: t.id, dueDate: t.dueDate, done: isDone(s, t),
      task: t })).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export const clientOf = (id: string | null): BillClient | undefined =>
  id === null ? undefined : CLIENTS.find((c) => c.id === id);

/** The billing module's hour entries, as the calculation reads them. */
export const hoursOf = (s: Pick<DemoState, "billLogs">): HourEntry[] =>
  entriesOf(s).map((e) => ({ employeeId: e.employeeId,
    projectId: e.projectId, date: e.date, minutes: e.minutes }));

/** Planned load counts only projects that are running or about to. */
export const loads = (p: Project): boolean => p.status === "active" ||
  p.status === "planning";

/** The assignments that load people: standing ones on running projects. */
export function loadingStaff(s: Made & Pick<DemoState, "prjStaff" |
  "prjGone">): Assignment[] {
  const on = new Set(projectsOf(s).filter(loads).map((p) => p.id));
  return standing(s).filter((a) => on.has(a.projectId));
}

/**
 * One person's capacity in the week that starts on `monday`: the
 * roster's shift on each day (a standard 8-hour day where no roster
 * covers the date), less the leave signed off on it. Leave still
 * waiting for a decision takes nothing off, and is counted so the
 * screen can say so.
 */
type Rows = ReturnType<DemoData["shifts"]["lib"]["build"]>;

export function rosterOf(d: DemoData): Rows {
  return d.shifts.lib.build({ assignments: d.shifts.seed.assignments,
    ramadan: null, edits: {}, unavailable: new Set() });
}

export function capacityFrom(d: DemoData, s: DemoState, rows: Rows,
  personId: string, monday: string): { cap: WeekCap; waiting: number } {
  const mine = requestRows(d, s).filter((r) => r.employeeId === personId);
  const booked = mine.filter((r) => r.state === "booked");
  const waiting = mine.filter((r) => r.state === "waiting").map((r) => ({
    start: r.startDate, end: r.endDate }));
  const row = rows.find((r) => r.employeeId === personId);
  const days: DayIn[] = weekDays(monday).map((date) => {
    const cell = row?.cells.find((c) => c.date === date);
    const workday = d.shifts.isWorkDay(date) &&
      d.shifts.holidayOn(date) === null;
    let shiftMinutes: number | null = null;
    if (cell !== undefined) {
      const def = cell.shiftId === null ? undefined
        : d.shifts.shifts.find((x) => x.id === cell.shiftId);
      shiftMinutes = def !== undefined && cell.kind === "shift"
        ? d.shifts.lib.netMinutes(def, cell.ramadan, date)
        : cell.kind === "leave" && workday ? DAY_MIN : 0;
    }
    const leaveHalves = booked.reduce((n, r) =>
      n + leaveHalvesOn(r, date), 0);
    return { date, shiftMinutes, workday, leaveHalves };
  });
  const waits = weekDays(monday).filter((x) => covers(waiting, x) &&
    d.shifts.isWorkDay(x)).length;
  return { cap: weekCapacity(days), waiting: waits };
}

/** The figures of one project, read from the plan, the shared task list
 * and the billing module's hours, to the demo's date. */
export function metricsOf(s: DemoState, p: Project, asOf: string) {
  const tasks = tasksOf(s, p.id);
  const staff = staffOf(s, p.id);
  return { tasks, staff, progress: progressOf(tasks),
    overdue: overdueOf(tasks, asOf),
    plan: hoursAgainstPlan(staff, hoursOf(s), p.billingProjectId, asOf) };
}

export interface GridCell {
  week: string;
  cap: WeekCap;
  waiting: number;
  loads: { projectId: string; minutes: number }[];
  load: number;
  fit: Fit;
  /** The person has a plan that week on a project that is on hold or
   * finished, left out of the load. */
  skipped: boolean;
}

export interface GridRow { personId: string; cells: GridCell[] }

/**
 * The week grid: every person planned on a running project, for `n`
 * weeks from the week of the demo's date. Capacity is the roster's
 * shift hours less leave signed off; load is the weekly hours of the
 * standing plans on running projects.
 */
export function gridOf(d: DemoData, s: DemoState, asOf: string, n: number):
  { weeks: string[]; rows: GridRow[] } {
  const weeks = weeksFrom(asOf, n);
  const rows = rosterOf(d);
  const on = loadingStaff(s);
  const all = standing(s);
  const ids = [...new Set(on.map((a) => a.personId))].sort((a, b) =>
    d.employee(a).name.en.localeCompare(d.employee(b).name.en));
  return { weeks, rows: ids.map((personId) => ({ personId,
    cells: weeks.map((week): GridCell => {
      const { cap, waiting } = capacityFrom(d, s, rows, personId, week);
      const loads = on.filter((a) => a.personId === personId &&
        activeIn(a, week)).map((a) => ({ projectId: a.projectId,
        minutes: a.hoursPerWeek * 60 }));
      const load = loads.reduce((x, l) => x + l.minutes, 0);
      return { week, cap, waiting, loads, load,
        fit: fitOf(load, cap.capacity),
        skipped: all.some((a) => a.personId === personId &&
          activeIn(a, week) && !on.includes(a)) };
    }) })) };
}
