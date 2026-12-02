/**
 * The shared task list (bb4 owns it): tasks people give each other in
 * the demo, marked done, and the comments on them. In-app only, no
 * email. Every area that makes a task (a letter, a message, a request)
 * adds it through `task-assign`; Home's "To do", the notifications,
 * "My tasks" and "Team today" read the same list.
 *
 * The daily work tasks seeded in the data (@payroll/demo-data,
 * `workTasks`) have the same shape; this slice adds to them and
 * records "done" for both. "Done" lives in `tasksDone` (state.tsx,
 * the list Home's Mark done already writes), so one fact is shown
 * everywhere. Contract: apps/web/DEMO.md, "Shared task list".
 */
import { cleanReason, isDeclineReason } from "./decline-reason";

/** What a task is about: a goal, a project, a letter, a message... */
export type TaskLinkType = "goal" | "project" | "letter" | "message" |
  "request" | "person" | "meeting";

export interface TaskLink {
  type: TaskLinkType;
  id: string;
}

/** Stored status. Overdue, due today and on track are worked out. */
export type TaskStatus = "open" | "done";

export interface SharedTask {
  /** `task-new-<n>` for tasks made in the demo. */
  id: string;
  title: string;
  assigneeId: string;
  /** Who gave the task (a manager, HR, the GM, or the person). */
  assignerId: string;
  /** ISO date. */
  dueDate: string;
  status: TaskStatus;
  linkedTo: TaskLink | null;
  /** Who made the record (the assigner, or an area acting for them). */
  createdBy: string;
  /** ISO date: the demo's today. */
  createdOn: string;
  /** A short note from the assigner; may be empty. */
  note: string;
}

export interface TaskComment {
  id: string;
  taskId: string;
  byId: string;
  /** ISO date: the demo's today. */
  on: string;
  text: string;
}

/** A shift swap or cover asked for in the demo (My schedule). */
export interface SwapAsk {
  id: string;
  kind: "swap" | "cover";
  fromId: string;
  toId: string;
  date: string;
  deciderId: string;
  reason: string;
  /** ISO date: the demo's today. */
  on: string;
}

/** A decision on a swap. A decline is recorded only with its reason. */
export type SwapVerdict = { verdict: "accept"; by: string; on: string }
  | { verdict: "decline"; by: string; on: string; reason: string };

export interface TasksSlice {
  /** Swaps asked for in the demo, newest first. */
  swapsMade: SwapAsk[];
  /** Swap id (seeded or made) to the manager's decision. */
  swapDecided: Record<string, SwapVerdict>;
  /** Tasks made in the demo, newest first. */
  tasksMade: SharedTask[];
  /** Task id to who marked it done (the id is also in tasksDone). */
  taskDoneBy: Record<string, { by: string; on: string }>;
  taskComments: TaskComment[];
  /** Counter for ids: made in the reducer, so StrictMode stays sound. */
  nextTask: number;
}

export type TaskDraft = Omit<SharedTask, "id" | "status">;

export type TasksAction =
  | { type: "task-assign"; draft: TaskDraft }
  | { type: "task-unassign"; id: string }
  | { type: "task-mark-done"; id: string; by: string; on: string }
  | { type: "task-reopen"; id: string }
  | { type: "task-comment"; taskId: string; byId: string; on: string;
    text: string }
  | { type: "swap-ask"; draft: Omit<SwapAsk, "id"> }
  | { type: "swap-ask-undo"; id: string }
  | { type: "swap-decide"; id: string; verdict: SwapVerdict }
  | { type: "swap-undecide"; id: string };

export const TASKS_INITIAL: TasksSlice = { swapsMade: [], swapDecided: {},
  tasksMade: [],
  taskDoneBy: {}, taskComments: [], nextTask: 1 };

/** The id the next `swap-ask` makes. */
export const nextSwapId = (s: TasksSlice): string =>
  `sw-new-${String(s.nextTask)}`;

/** The id the next `task-assign` makes, for a toast's undo. */
export const nextTaskId = (s: TasksSlice): string =>
  `task-new-${String(s.nextTask)}`;

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

interface WithDone extends TasksSlice {
  tasksDone: string[];
}

export function reduceTasks<S extends WithDone>(s: S, a: TasksAction): S {
  switch (a.type) {
    case "task-assign":
      return { ...s, tasksMade: [{ ...a.draft, id: nextTaskId(s),
        status: "open" }, ...s.tasksMade], nextTask: s.nextTask + 1 };
    case "task-unassign":
      return { ...s, tasksMade: s.tasksMade.filter((x) => x.id !== a.id),
        taskComments: s.taskComments.filter((x) => x.taskId !== a.id),
        taskDoneBy: without(s.taskDoneBy, a.id),
        tasksDone: s.tasksDone.filter((x) => x !== a.id) };
    case "task-mark-done":
      return { ...s, taskDoneBy: { ...s.taskDoneBy,
        [a.id]: { by: a.by, on: a.on } },
      tasksDone: s.tasksDone.includes(a.id) ? s.tasksDone
        : [...s.tasksDone, a.id] };
    case "task-reopen":
      return { ...s, taskDoneBy: without(s.taskDoneBy, a.id),
        tasksDone: s.tasksDone.filter((x) => x !== a.id) };
    case "task-comment":
      return { ...s, taskComments: [...s.taskComments, { id:
        `tc-${String(s.nextTask)}`, taskId: a.taskId, byId: a.byId,
      on: a.on, text: a.text }], nextTask: s.nextTask + 1 };
    case "swap-ask":
      return { ...s, swapsMade: [{ ...a.draft,
        id: `sw-new-${String(s.nextTask)}` }, ...s.swapsMade],
      nextTask: s.nextTask + 1 };
    case "swap-ask-undo":
      return { ...s, swapsMade: s.swapsMade.filter((x) => x.id !== a.id),
        swapDecided: without(s.swapDecided, a.id) };
    case "swap-decide": {
      // The one rule for every decline: no valid reason, no decline.
      const v = a.verdict;
      if (v.verdict === "accept") {
        return { ...s, swapDecided: { ...s.swapDecided, [a.id]: v } };
      }
      if (!isDeclineReason(v.reason)) return s;
      return { ...s, swapDecided: { ...s.swapDecided, [a.id]: { ...v,
        reason: cleanReason(v.reason) } } };
    }
    case "swap-undecide":
      return { ...s, swapDecided: without(s.swapDecided, a.id) };
  }
}
