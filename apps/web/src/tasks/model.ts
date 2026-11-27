import type {
  HomeNotification,
  HomeTask,
} from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { SharedTask } from "../demo/tasks-state";
import { personFor } from "../demo/time-off";

/**
 * The shared task list as the screens read it (pure). Seeded work
 * tasks come from the Time chunk; tasks made in the demo from the
 * store. Only tasks made in the demo reach Home's "To do" and the
 * notifications: the seeded daily work is on "My tasks" and "Team
 * today", so Home's counts at the start do not move.
 */

/** Done, Overdue, Due today, On track: worked out from the due date. */
export type TaskPhase = "done" | "overdue" | "due-today" | "on-track";

const dayNo = (iso: string): number =>
  Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) / 86400000;

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const daysFrom = (from: string, to: string): number =>
  dayNo(to) - dayNo(from);

export function phaseOf(dueDate: string, asOf: string, done: boolean)
  : TaskPhase {
  if (done) return "done";
  const n = daysFrom(asOf, dueDate);
  return n < 0 ? "overdue" : n === 0 ? "due-today" : "on-track";
}

/** Sorting: overdue first, then due today, on track, done; then date. */
export const PHASE_ORDER: Record<TaskPhase, number> = { overdue: 0,
  "due-today": 1, "on-track": 2, done: 3 };

export const isDone = (s: Pick<DemoState, "tasksDone">, t: { id: string;
  status: string }): boolean => t.status === "done" ||
  s.tasksDone.includes(t.id);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "28 Oct". */
export const shortDay = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** "Due today", "Due tomorrow", "Due 3 Nov", "2 days overdue". */
export function dueWords(dueDate: string, asOf: string): string {
  const n = daysFrom(asOf, dueDate);
  if (n === 0) return "Due today";
  if (n === 1) return "Due tomorrow";
  if (n === -1) return "1 day overdue";
  if (n < 0) return `${-n} days overdue`;
  return `Due ${shortDay(dueDate)}`;
}

/** Tasks made in the demo for this person, newest first. */
export const madeFor = (s: DemoState, personId: string): SharedTask[] =>
  s.tasksMade.filter((t) => t.assigneeId === personId);

/** Where a task opens: the viewer's own list. */
export const TASKS_HREF = hrefOf("me", "tasks");

/**
 * Home "To do" rows for tasks given to the viewer in the demo. They
 * are To do, never "Waiting for a decision".
 */
export function assignedInbox(d: DemoData, s: DemoState)
  : (HomeTask & { href: string })[] {
  const me = personFor(d, s.role);
  const asOf = d.people.asOf;
  return madeFor(s, me).filter((t) => t.assignerId !== me).map((t) => {
    const n = daysFrom(asOf, t.dueDate);
    const from = d.people.person(t.assignerId)?.name.en ?? "";
    return { id: t.id, assigneeId: me, title: t.title,
      detail: `From ${from}`, dueOn: { iso: t.dueDate,
        display: shortDay(t.dueDate) }, dueText: dueWords(t.dueDate, asOf),
      urgency: n < 0 ? "overdue" : n <= 7 ? "soon" : "later",
      priority: n <= 1 ? "high" : "normal", status: "open",
      completedOn: null, source: { kind: "checklist", id: t.id },
      subjectEmployeeId: null, target: TASKS_HREF, href: TASKS_HREF };
  });
}

/** A notification for each task given to the viewer in the demo. */
export function assignedNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  const asOf = d.people.asOf;
  return madeFor(s, me).filter((t) => t.assignerId !== me).map((t) => ({
    id: `note-${t.id}`, assigneeId: me, createdOn: { iso: t.createdOn,
      display: shortDay(t.createdOn) }, agoText: "Today", level: "action",
    title: `${d.people.person(t.assignerId)?.name.en ?? ""} gave you a ` +
      "task", body: `${t.title}. ${dueWords(t.dueDate, asOf)}.`,
    read: false, source: { kind: "task", id: t.id }, target: TASKS_HREF,
    href: TASKS_HREF }));
}

/**
 * A notification for each swap asked in the demo that waits for the
 * viewer's decision (the seeded ones are on Schedules only).
 */
export function swapNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  const href = hrefOf("time-off", "schedules");
  return s.swapsMade.filter((x) => x.deciderId === me &&
    s.swapDecided[x.id] === undefined).map((x) => {
    const from = d.people.person(x.fromId)?.name.en ?? "";
    const to = d.people.person(x.toId)?.name.en ?? "";
    return { id: `note-${x.id}`, assigneeId: me, createdOn: { iso: x.on,
      display: shortDay(x.on) }, agoText: "Today", level: "action",
      title: `${from} asked for a shift ${x.kind === "swap" ? "swap"
        : "cover"}`, body: `With ${to}, ${shortDay(x.date)}. Decide on ` +
        "Schedules.", read: false, source: { kind: "swap", id: x.id },
      target: href, href };
  });
}
