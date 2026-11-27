import type {
  ScheduleCellRow,
  ScheduleRowData,
  SwapRow,
  TimeData,
  WorkTaskRow,
} from "../demo/data/time-types";
import type { DemoState } from "../demo/state";
import type { SwapAsk } from "../demo/tasks-state";
import {
  isDone,
  PHASE_ORDER,
  phaseOf,
  type TaskPhase,
} from "../tasks/model";

/**
 * Operations (bb4): schedules, attendance today and team today, worked
 * out from the Time data and the store (pure, so the tests read the
 * same thing the screens show).
 */

/* ------------------------------ Schedules ------------------------ */

export type SwapState = "waiting" | "accepted" | "declined";

export interface SwapView extends SwapRow {
  state: SwapState;
  /** Asked in this demo (can be withdrawn while waiting). */
  isNew: boolean;
  decidedBy: string | null;
}

/** Seeded swaps and the ones asked here, with the decisions made. */
export function swapsOf(t: TimeData, s: Pick<DemoState, "swapsMade" |
  "swapDecided">): SwapView[] {
  const made = s.swapsMade.map((x: SwapAsk): SwapRow => ({ id: x.id,
    kind: x.kind, fromId: x.fromId, toId: x.toId, date: x.date,
    deciderId: x.deciderId, status: "waiting", reason: x.reason }));
  return [...made, ...t.schedule.swaps].map((x) => {
    const d = s.swapDecided[x.id];
    const state: SwapState = d !== undefined ? d.verdict === "accept"
      ? "accepted" : "declined" : x.status;
    return { ...x, state, isNew: x.id.startsWith("sw-new-"),
      decidedBy: d?.by ?? null };
  });
}

/** The rows with every swap accepted in the demo applied. */
export function scheduleRows(t: TimeData, s: Pick<DemoState,
  "swapsMade" | "swapDecided">): ScheduleRowData[] {
  return swapsOf(t, s).filter((x) => x.state === "accepted" &&
    s.swapDecided[x.id] !== undefined).reduce((rows, x) => {
    const at = (id: string) => rows.find((r) => r.employeeId === id)
      ?.cells.find((c) => c.date === x.date);
    const a = at(x.fromId);
    const b = at(x.toId);
    if (a === undefined || b === undefined) return rows;
    return rows.map((r) => r.employeeId !== x.fromId &&
      r.employeeId !== x.toId ? r : { ...r, cells: r.cells.map((c) =>
      c.date !== x.date ? c : r.employeeId === x.fromId ? b : a) });
  }, t.schedule.rows);
}

/** A week is published from the data, or by Planning in the demo. */
export const weekPublished = (w: { id: string; status: string },
  s: Pick<DemoState, "timeDecided">): boolean =>
  w.status === "published" || s.timeDecided[w.id] !== undefined;

/** The Monday of the week holding a date (weeks start on Monday). */
export function mondayOf(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** People on a working shift that day, for the coverage line. */
export const onShift = (rows: ScheduleRowData[], date: string): number =>
  rows.filter((r) => r.cells.some((c) => c.date === date &&
    (c.kind === "day" || c.kind === "late" || c.kind === "night")))
    .length;

/** Can this cell be offered in a swap? A working shift, after today. */
export const swappable = (c: ScheduleCellRow, asOf: string): boolean =>
  c.date > asOf && (c.kind === "day" || c.kind === "late" ||
    c.kind === "night");

/* --------------------------- Attendance today -------------------- */

export type Presence = "present" | "late" | "absent" | "leave" |
  "remote";

export interface PresenceRow {
  id: string;
  presence: Presence;
  clockIn: string | null;
  lateMinutes: number;
}

const minutes = (hm: string): number => Number(hm.slice(0, 2)) * 60 +
  Number(hm.slice(3, 5));

/**
 * Everyone on the payroll today, as the clocks have it. Late is past
 * the sample grace after 08:00. No record and no leave is absent.
 * Remote is from the work-from-home rule (Fridays only), so none today.
 */
export function presenceRows(t: TimeData, visible: Set<string>)
  : PresenceRow[] {
  return t.activeToday.filter((id) => visible.has(id)).map((id) => {
    const day = t.days.find((d) => d.employeeId === id &&
      d.date === t.asOf);
    const late = day?.clockIn == null ? 0
      : Math.max(0, minutes(day.clockIn) - 480);
    const presence: Presence = day === undefined ? "absent"
      : day.state === "leave" ? "leave"
        : day.state === "absent-unpaid" ? "absent"
          : late > t.lateGraceMinutes ? "late" : "present";
    return { id, presence, clockIn: day?.clockIn ?? null,
      lateMinutes: late };
  });
}

export type ExceptionKind = "late" | "absent" | "missing" | "overtime";

export interface AttendanceException {
  id: string;
  kind: ExceptionKind;
  /** The person, or null for a badge no one owns. */
  employeeId: string | null;
  /** Where the decision is made: a Time page slug path. */
  page: string[];
  detail: string;
}

/** Today's exceptions, each tied to the Time decision it needs. */
export function exceptionsToday(t: TimeData, rows: PresenceRow[],
  s: Pick<DemoState, "timeDecided" | "punchMatched">)
  : AttendanceException[] {
  const ids = new Set(rows.map((r) => r.id));
  const out: AttendanceException[] = [];
  for (const r of rows) {
    if (r.presence === "late") {
      out.push({ id: `late-${r.id}`, kind: "late", employeeId: r.id,
        page: ["register", r.id], detail: `In at ${r.clockIn ?? ""}, ` +
          `${r.lateMinutes} minutes after the shift start` });
    }
    if (r.presence === "absent") {
      out.push({ id: `absent-${r.id}`, kind: "absent", employeeId: r.id,
        page: ["register", r.id], detail: "No clock-in and no leave " +
          "booked" });
    }
  }
  for (const u of t.unmatched.filter((x) => x.date === t.asOf &&
    s.punchMatched[x.id] === undefined)) {
    out.push({ id: `missing-${u.id}`, kind: "missing", employeeId: null,
      page: ["punches"], detail: `${u.reader}, ${u.time}: ${u.reason}` });
  }
  for (const c of t.claims.filter((x) => x.date === t.asOf &&
    x.phase === "waiting" && ids.has(x.employeeId) &&
    s.timeDecided[x.id] === undefined)) {
    out.push({ id: `ot-${c.id}`, kind: "overtime",
      employeeId: c.employeeId, page: ["overtime", c.id],
      detail: `${c.minutes} minutes of overtime to decide` });
  }
  return out;
}

/* ------------------------------ Team today ----------------------- */

export interface TaskView {
  id: string;
  title: string;
  assigneeId: string;
  assignerId: string;
  dueDate: string;
  phase: TaskPhase;
  linkedTo: WorkTaskRow["linkedTo"] | { type: string; id: string;
    label: string } | null;
  /** Given in this demo (the shared task list), not seeded. */
  isNew: boolean;
  note: string;
}

/** Seeded work and tasks given in the demo, overdue first. */
export function tasksOf(t: TimeData, s: Pick<DemoState, "tasksMade" |
  "tasksDone">, personIds?: Set<string>): TaskView[] {
  const made = s.tasksMade.map((x) => ({ ...x, linkedTo: x.linkedTo ===
    null ? null : { ...x.linkedTo, label: "" }, isNew: true }));
  const seeded = t.workTasks.map((x) => ({ ...x, isNew: false }));
  return [...made, ...seeded].filter((x) => personIds === undefined ||
    personIds.has(x.assigneeId)).map((x) => ({ id: x.id, title: x.title,
    assigneeId: x.assigneeId, assignerId: x.assignerId,
    dueDate: x.dueDate, phase: phaseOf(x.dueDate, t.asOf, isDone(s, x)),
    linkedTo: x.linkedTo, isNew: x.isNew, note: x.note }))
    .sort(byUrgency);
}

export const byUrgency = (a: TaskView, b: TaskView): number =>
  PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] ||
  a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id);

export interface PersonToday {
  id: string;
  presence: Presence;
  clockIn: string | null;
  /** Today's planned shift, e.g. "Day, 08:00 to 17:00". */
  shift: ScheduleCellRow | null;
  tasks: TaskView[];
  overdue: number;
  dueToday: number;
  /** The nearest open deadline, or null when all is done. */
  next: TaskView | null;
}

/** Per person today: status, shift, tasks and the next deadline. */
export function teamToday(t: TimeData, s: Pick<DemoState, "tasksMade" |
  "tasksDone" | "swapsMade" | "swapDecided">, visible: Set<string>)
  : PersonToday[] {
  const rows = scheduleRows(t, s);
  const tasks = tasksOf(t, s, visible);
  return presenceRows(t, visible).map((p) => {
    const mine = tasks.filter((x) => x.assigneeId === p.id);
    const open = mine.filter((x) => x.phase !== "done");
    return { id: p.id, presence: p.presence, clockIn: p.clockIn,
      shift: rows.find((r) => r.employeeId === p.id)?.cells.find((c) =>
        c.date === t.asOf) ?? null, tasks: mine,
      overdue: open.filter((x) => x.phase === "overdue").length,
      dueToday: open.filter((x) => x.phase === "due-today").length,
      next: open[0] ?? null };
  }).sort((a, b) => b.overdue - a.overdue || b.dueToday - a.dueToday ||
    (a.next?.dueDate ?? "9").localeCompare(b.next?.dueDate ?? "9") ||
    a.id.localeCompare(b.id));
}
