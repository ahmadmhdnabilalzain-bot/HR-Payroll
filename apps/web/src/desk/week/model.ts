import type { DayRow } from "../../demo/data/time-types";
import type { TaskView } from "../../ops/model";
import { attendees, meetsOn, type Meeting } from "../../meetings/model";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** The smallest team a count of tasks is shown for to a line manager. */
export const TEAM_MIN = 5;

/** Everyone with a working seat sees their own week. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly;

export interface WeekDay {
  date: string;
  /** "Mon", "Tue" ... */
  name: string;
  /** "weekend", a holiday's name, or "". */
  off: string;
  state: DayRow["state"] | "none";
  in: string | null;
  out: string | null;
  minutes: number;
  due: TaskView[];
}

export interface Week {
  employeeId: string;
  monday: string;
  days: WeekDay[];
  minutes: number;
  clockedDays: number;
  tasks: TaskView[];
  done: number;
  open: number;
  late: number;
}

const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The Monday of the week that holds a date, moved by whole weeks. */
export function mondayOf(iso: string, weeks = 0): string {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDaysIso(iso, -((dow + 6) % 7) + 7 * weeks);
}

export const hm = (minutes: number): string =>
  `${String(Math.floor(minutes / 60))} h ${String(minutes % 60)
    .padStart(2, "0")} min`;

/** One person's week: clocked time and the tasks due, side by side. */
export function weekOf(c: DeskCtx, days: readonly DayRow[],
  employeeId: string, monday: string): Week {
  const mine = c.tasks.filter((t) => t.assigneeId === employeeId);
  const out: WeekDay[] = [];
  for (let i = 0; i < 7; i += 1) {
    const date = addDaysIso(monday, i);
    const row = days.find((d) => d.employeeId === employeeId &&
      d.date === date);
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
    const holiday = c.d.people.holidayOn(date);
    out.push({ date, name: NAMES[dow]!,
      off: dow === 0 || dow === 6 ? "weekend" : (holiday ?? ""),
      state: row?.state ?? "none", in: row?.clockIn ?? null,
      out: row?.clockOut ?? null, minutes: row?.workedMinutes ?? 0,
      due: mine.filter((t) => t.dueDate === date) });
  }
  const tasks = out.flatMap((d) => d.due);
  return { employeeId, monday, days: out, tasks,
    minutes: out.reduce((n, d) => n + d.minutes, 0),
    clockedDays: out.filter((d) => d.minutes > 0).length,
    done: tasks.filter((t) => t.phase === "done").length,
    open: tasks.filter((t) => t.phase !== "done").length,
    late: tasks.filter((t) => t.phase === "overdue").length };
}

/** The week in a sentence, for the note and the item page. */
export function summaryWords(w: Week): string {
  const n = (k: number, one: string, many: string): string =>
    `${String(k)} ${k === 1 ? one : many}`;
  const time = w.clockedDays === 0 ? "No time clocked."
    : `${hm(w.minutes)} clocked over ${n(w.clockedDays, "day", "days")}.`;
  const work = w.tasks.length === 0 ? "No tasks were due."
    : `${n(w.tasks.length, "task was", "tasks were")} due: ` +
      `${String(w.done)} done, ${String(w.open)} open` +
      `${w.late > 0 ? `, ${String(w.late)} late` : ""}.`;
  return `${time} ${work}`;
}

/** A team's tasks this week, counts only. */
export interface TeamWeek { people: number; due: number; done: number;
  open: number; late: number; masked: boolean }

export function teamWeek(c: DeskCtx, monday: string): TeamWeek | null {
  const v = c.viewer;
  if (v.readOnly) return null;
  const office = isOffice(v);
  if (!office && v.role !== "manager") return null;
  const ids = office ? new Set(c.staff.map((p) => p.id)) : v.reports;
  const end = addDaysIso(monday, 6);
  const tasks = c.tasks.filter((t) => ids.has(t.assigneeId) &&
    t.dueDate >= monday && t.dueDate <= end);
  const masked = !office && ids.size < TEAM_MIN;
  return { people: ids.size, masked,
    due: tasks.length, done: tasks.filter((t) => t.phase === "done").length,
    open: tasks.filter((t) => t.phase !== "done").length,
    late: tasks.filter((t) => t.phase === "overdue").length };
}

export const keyOf = (employeeId: string, monday: string): string =>
  `${employeeId}_${monday}`;

export const parseKey = (key: string): { employeeId: string;
  monday: string } | null => {
  const m = /^([\w-]+)_(\d{4}-\d{2}-\d{2})$/.exec(key);
  return m === null ? null : { employeeId: m[1]!, monday: m[2]! };
};

export const sentEntries = (s: DeskSlice): DeskEntry[] =>
  entriesOf(s, IDEA, "week-send");

/** Who may read a sent week: its owner, their approver, and HR or the
 * General manager. Never a peer, never IT. */
export function mayRead(c: DeskCtx, employeeId: string): boolean {
  const v = c.viewer;
  if (v.readOnly) return false;
  return employeeId === v.me || isOffice(v) ||
    c.person(employeeId)?.approverId === v.me;
}

/** Weeks sent that this viewer may read, newest first. */
export function sentTo(c: DeskCtx, s: DeskSlice): DeskEntry[] {
  return sentEntries(s).filter((e) => {
    const k = parseKey(e.ref);
    return k !== null && k.employeeId !== c.viewer.me &&
      mayRead(c, k.employeeId);
  }).reverse();
}

/** A meeting on a day of the week. */
export interface WeekMeeting { date: string; meeting: Meeting }

/** The meetings a person is in, Monday to Friday of the week, and the
 * minutes saved for any meeting they are in. */
export function meetingsWeek(items: readonly Meeting[], me: string,
  monday: string): { days: WeekMeeting[]; saved: Meeting[] } {
  const mine = items.filter((m) => attendees(m).includes(me));
  const days = [0, 1, 2, 3, 4].map((i) => addDaysIso(monday, i))
    .flatMap((date) => mine.filter((m) => meetsOn(m, date))
      .sort((a, b) => a.time.localeCompare(b.time))
      .map((meeting) => ({ date, meeting })));
  return { days, saved: mine.filter((m) => m.minutes !== null) };
}
