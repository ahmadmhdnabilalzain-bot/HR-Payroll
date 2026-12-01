import { countLeaveHalves } from "@payroll/engine";
import { daysInMonth, isoOf, shiftMonth, weekdayOf } from "../billing/dates";
import type { Assignment, HourEntry, Phase, PlanTask } from "./types";

/**
 * The pure sums of the projects module: capacity, load, planned and used
 * hours, progress and overdue tasks. Whole minutes throughout (hours are
 * only written for reading); dates are ISO strings and no clock is read.
 */

/** A standard working day when no roster says otherwise: 8 hours. */
export const DAY_MIN = 480;

/** The date `n` days after (or before) `iso`. */
export function addDays(iso: string, n: number): string {
  let month = iso.slice(0, 7);
  let day = Number(iso.slice(8, 10)) + n;
  while (day > daysInMonth(month)) {
    day -= daysInMonth(month);
    month = shiftMonth(month, 1);
  }
  while (day < 1) {
    month = shiftMonth(month, -1);
    day += daysInMonth(month);
  }
  return isoOf(month, day);
}

/** The Monday of the week that holds `iso`. */
export const mondayOf = (iso: string): string =>
  addDays(iso, -((weekdayOf(iso) + 6) % 7));

/** The seven dates of the week that starts on `monday`. */
export const weekDays = (monday: string): string[] =>
  Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** The Mondays of `n` weeks, from the week that holds `from`. */
export const weeksFrom = (from: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => addDays(mondayOf(from), 7 * i));

/** Whole weeks between two Mondays. */
const weeksBetween = (a: string, b: string): number => {
  let n = 0;
  let at = a;
  while (at < b) {
    at = addDays(at, 7);
    n += 1;
  }
  return n;
};

/* ------------------------------ capacity ------------------------- */

export interface DayIn {
  date: string;
  /**
   * Scheduled shift minutes the roster gives that day (0 for a rest
   * day or a holiday); null when no roster covers the person or the day.
   */
  shiftMinutes: number | null;
  /** A working day of the company (Monday to Friday, not a holiday). */
  workday: boolean;
  /** Leave signed off on the day, in half-days: 0, 1 (a half day) or
   * 2 (a full day). Two requests on one day never take more than 2. */
  leaveHalves: number;
}

/**
 * Half-days of one booked leave request that fall on `date`, by the
 * engine's own count (`countLeaveHalves`, the rule the rest of the app
 * uses). A one-day request of one half is a half day; any other request
 * counts each of its days in full.
 */
export function leaveHalvesOn(r: { startDate: string; endDate: string;
  halves: number }, date: string): number {
  if (date < r.startDate || date > r.endDate) return 0;
  const part = r.startDate === r.endDate && r.halves === 1 ? "am" : "full";
  const count = countLeaveHalves({ start: r.startDate, end: r.endDate,
    startPart: part, endPart: part }, "calendar",
  { restDates: new Set(), holidayDates: new Set() });
  return count.dates.find((x) => x.date === date)?.halves ?? 0;
}

export interface DayCap { date: string; scheduled: number; leave: number;
  capacity: number }

/** One day: the shift (or a standard day when there is no roster) less
 * the leave booked on it, a half day taking half the shift. A day off
 * the roster has no leave to take. */
export function dayCapacity(i: DayIn): DayCap {
  const scheduled = i.shiftMinutes ?? (i.workday ? DAY_MIN : 0);
  const halves = Math.min(2, Math.max(0, i.leaveHalves));
  const leave = Math.round(scheduled * halves / 2);
  return { date: i.date, scheduled, leave, capacity: scheduled - leave };
}

export interface WeekCap { days: DayCap[]; scheduled: number; leave: number;
  capacity: number }

/** A week: scheduled shift minutes less leave minutes. */
export function weekCapacity(days: readonly DayIn[]): WeekCap {
  const ds = days.map(dayCapacity);
  const scheduled = ds.reduce((n, d) => n + d.scheduled, 0);
  const leave = ds.reduce((n, d) => n + d.leave, 0);
  return { days: ds, scheduled, leave, capacity: scheduled - leave };
}

/** True when a date falls inside any of the (inclusive) ranges. */
export const covers = (ranges: readonly { start: string; end: string }[],
  date: string): boolean => ranges.some((r) => r.start <= date &&
  date <= r.end);

/* ------------------------------ load ----------------------------- */

/** The assignment is on in the week that starts on `monday`. */
export const activeIn = (a: Pick<Assignment, "from" | "to">,
  monday: string): boolean => a.from <= addDays(monday, 6) && a.to >= monday;

/** Planned minutes of a person in a week, over the given assignments. */
export function loadMinutes(list: readonly Assignment[], personId: string,
  monday: string): number {
  return list.filter((a) => a.personId === personId && activeIn(a, monday))
    .reduce((n, a) => n + a.hoursPerWeek * 60, 0);
}

/** over: more planned than capacity; fit: at least 80 per cent of it;
 * under: less than that; away: no capacity and nothing planned. */
export type Fit = "over" | "fit" | "under" | "away";

export function fitOf(load: number, capacity: number): Fit {
  if (load > capacity) return "over";
  if (capacity === 0) return "away";
  return load * 100 >= capacity * 80 ? "fit" : "under";
}

/* ------------------------- planned and used ---------------------- */

/** Calendar weeks (Monday to Sunday) an assignment touches. */
export const weeksSpan = (a: Pick<Assignment, "from" | "to">): number =>
  a.to < a.from ? 0 : weeksBetween(mondayOf(a.from), mondayOf(a.to)) + 1;

/** Planned minutes of one assignment over its whole span. */
export const plannedOne = (a: Assignment): number =>
  a.hoursPerWeek * 60 * weeksSpan(a);

export const plannedMinutes = (list: readonly Assignment[]): number =>
  list.reduce((n, a) => n + plannedOne(a), 0);

/** Planned minutes of one assignment up to the week that holds `asOf`. */
export function plannedToDateOne(a: Assignment, asOf: string): number {
  if (a.from > asOf) return 0;
  const stop = a.to < asOf ? a.to : asOf;
  return a.hoursPerWeek * 60 * weeksSpan({ from: a.from, to: stop });
}

export const plannedToDate = (list: readonly Assignment[], asOf: string):
  number => list.reduce((n, a) => n + plannedToDateOne(a, asOf), 0);

/** Minutes logged on a billing project up to `asOf` (all entries,
 * billable or not, are time spent). */
export function usedMinutes(entries: readonly HourEntry[],
  billingId: string | null, asOf: string): number {
  if (billingId === null) return 0;
  return entries.filter((e) => e.projectId === billingId &&
    e.date <= asOf).reduce((n, e) => n + e.minutes, 0);
}

/** untracked: no billing project linked; none: nothing planned;
 * within: used no more than planned to date; ahead: used more than
 * planned to date; over: used more than the whole plan. */
export type PlanState = "untracked" | "none" | "within" | "ahead" | "over";

export interface HoursAgainstPlan {
  planned: number;
  toDate: number;
  used: number;
  /** Whole per cent of the plan used (0 when nothing is planned). */
  pct: number;
  state: PlanState;
}

export function hoursAgainstPlan(list: readonly Assignment[],
  entries: readonly HourEntry[], billingId: string | null, asOf: string):
  HoursAgainstPlan {
  const planned = plannedMinutes(list);
  const toDate = plannedToDate(list, asOf);
  const used = usedMinutes(entries, billingId, asOf);
  const pct = planned === 0 ? 0 : Math.floor((used * 200 + planned) /
    (2 * planned));
  const state: PlanState = billingId === null ? "untracked"
    : planned === 0 ? "none" : used > planned ? "over"
      : used > toDate ? "ahead" : "within";
  return { planned, toDate, used, pct, state };
}

/** Minutes each person logged on a billing project to `asOf`. */
export function usedByPerson(entries: readonly HourEntry[],
  billingId: string | null, asOf: string): { employeeId: string;
  minutes: number }[] {
  if (billingId === null) return [];
  const sums = new Map<string, number>();
  for (const e of entries) {
    if (e.projectId === billingId && e.date <= asOf) {
      sums.set(e.employeeId, (sums.get(e.employeeId) ?? 0) + e.minutes);
    }
  }
  return [...sums].map(([employeeId, minutes]) => ({ employeeId, minutes }))
    .sort((a, b) => a.employeeId.localeCompare(b.employeeId));
}

/* --------------------------- tasks ------------------------------- */

export interface Progress { done: number; total: number; pct: number }

/** Progress is tasks done over tasks set, in whole per cent. */
export function progressOf(tasks: readonly Pick<PlanTask, "done">[]):
  Progress {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const pct = total === 0 ? 0 : Math.floor((done * 200 + total) /
    (2 * total));
  return { done, total, pct };
}

/** Open tasks whose due date is before `asOf`, oldest due first. */
export const overdueOf = <T extends PlanTask>(tasks: readonly T[],
  asOf: string): T[] => tasks.filter((t) => !t.done && t.dueDate < asOf)
  .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

/** Tasks that fall in a phase: due between its two dates. */
export const tasksInPhase = <T extends PlanTask>(tasks: readonly T[],
  p: Pick<Phase, "start" | "end">): T[] => tasks.filter((t) =>
  t.dueDate >= p.start && t.dueDate <= p.end);

export type PhaseState = "past" | "current" | "upcoming";

export const phaseState = (p: Pick<Phase, "start" | "end">, asOf: string):
  PhaseState => p.end < asOf ? "past" : p.start > asOf ? "upcoming"
  : "current";
