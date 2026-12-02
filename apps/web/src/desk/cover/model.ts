import { addDaysIso, isOffice, type DeskCtx, type Leave, type Viewer }
  from "../ctx";
import { entriesOf, type DeskSlice } from "../log";
import type { TaskView } from "../../ops/model";

export const IDEA = "desk-cover";

/** How far ahead a coming absence is planned for (days). */
export const LOOK_AHEAD_DAYS = 30;

/** One open task of the person who is away, and who could hold it. */
export interface CoverTask {
  task: TaskView;
  /** The colleague proposed to hold it, or null when nobody is free. */
  backupId: string | null;
  /** Why this colleague: the basis shown beside the name. */
  basis: string;
  /** The task a person booked for the backup, or null. */
  bookedTaskId: string | null;
  /** True when someone declined cover for this task. */
  waived: boolean;
  /** The reason cover was declined with, or "" (a decline only). */
  waivedNote: string;
  /** "before": due before the first day away, so it may be finished
   * first; "during": due while away. */
  when: "before" | "during";
}

export interface Absence {
  /** Stable key: the person and the first day away. */
  key: string;
  employeeId: string;
  from: string;
  to: string;
  /** The day after `to`. */
  backOn: string;
  /** Booked leave, or leave still waiting for its decision. */
  state: "booked" | "waiting";
  tasks: CoverTask[];
  /** Tasks with no cover booked or waived yet. */
  open: number;
}

export const keyOf = (employeeId: string, from: string): string =>
  `${employeeId}_${from}`;

const overlaps = (a: Leave, from: string, to: string): boolean =>
  a.startDate <= to && a.endDate >= from;

/** Merge consecutive or overlapping leave spans of one person. */
function spansOf(leave: readonly Leave[], employeeId: string)
  : { from: string; to: string }[] {
  const own = leave.filter((l) => l.employeeId === employeeId)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const out: { from: string; to: string }[] = [];
  for (const l of own) {
    const last = out.at(-1);
    if (last !== undefined && l.startDate <= addDaysIso(last.to, 1)) {
      if (l.endDate > last.to) last.to = l.endDate;
    } else out.push({ from: l.startDate, to: l.endDate });
  }
  return out;
}

/**
 * A backup for one task: a colleague in the same department who is not
 * away at any time of the span, with the fewest open tasks (ties go to
 * the lower id). No colleague free: the person's own approver if they
 * are in. Never the person, never someone who has left. It is a
 * proposal; a person books it.
 */
export function backupFor(c: DeskCtx, employeeId: string, from: string,
  to: string, load: ReadonlyMap<string, number>)
  : { id: string | null; basis: string } {
  const me = c.person(employeeId);
  if (me === undefined) return { id: null, basis: "No record of the person." };
  const free = (id: string): boolean => !c.leave.some((l) =>
    l.employeeId === id && overlaps(l, from, to));
  const sameRole = (id: string): boolean =>
    c.person(id)?.role.en === me.role.en;
  const peers = c.staff.filter((p) => p.id !== employeeId &&
    p.departmentId === me.departmentId && free(p.id))
    .sort((a, b) => Number(sameRole(b.id)) - Number(sameRole(a.id)) ||
      (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0) ||
      a.id.localeCompare(b.id));
  const first = peers[0];
  if (first !== undefined) {
    const n = load.get(first.id) ?? 0;
    return { id: first.id, basis: `${sameRole(first.id)
      ? "Same role and department" : "Same department"}, in all through ` +
      `the span, ${String(n)} open ${n === 1 ? "task" : "tasks"}.` };
  }
  const boss = c.person(me.approverId);
  if (boss !== undefined && boss.status !== "left" && free(boss.id)) {
    return { id: boss.id, basis: "No one in the department is free; " +
      "the person's own signer is." };
  }
  return { id: null, basis: "No one in the department is free." };
}

/** Everyone who is away now or soon, with the work they leave open. */
export function absencesOf(c: DeskCtx, s: DeskSlice): Absence[] {
  const horizon = addDaysIso(c.asOf, LOOK_AHEAD_DAYS);
  const load = new Map<string, number>();
  for (const t of c.tasks) {
    if (t.phase !== "done") {
      load.set(t.assigneeId, (load.get(t.assigneeId) ?? 0) + 1);
    }
  }
  const out: Absence[] = [];
  for (const p of c.staff) {
    for (const state of ["booked", "waiting"] as const) {
      const rows = state === "booked" ? c.leave : c.waiting;
      for (const span of spansOf(rows, p.id)) {
        if (span.to < c.asOf || span.from > horizon) continue;
        out.push(absenceOf(c, s, load, p.id, state, span));
      }
    }
  }
  return out.sort((a, b) => a.from.localeCompare(b.from) ||
    a.employeeId.localeCompare(b.employeeId));
}

function absenceOf(c: DeskCtx, s: DeskSlice,
  load: ReadonlyMap<string, number>, employeeId: string,
  state: Absence["state"], span: { from: string; to: string }): Absence {
  const key = keyOf(employeeId, span.from);
  const booked = entriesOf(s, IDEA, "cover-book");
  const waived = entriesOf(s, IDEA, "cover-waive");
  const tasks = c.tasks.filter((t) => t.assigneeId === employeeId &&
    t.phase !== "done" && t.dueDate <= span.to).map((t): CoverTask => {
    const b = backupFor(c, employeeId, span.from, span.to, load);
    const hit = booked.filter((e) => e.ref === key &&
      e.data["sourceId"] === t.id).at(-1);
    const no = waived.filter((e) => e.ref === key &&
      e.data["sourceId"] === t.id).at(-1);
    return { task: t, backupId: b.id, basis: b.basis,
      bookedTaskId: hit === undefined ? null : String(hit.data["taskId"]),
      waived: no !== undefined, waivedNote: no?.note ?? "",
      when: t.dueDate < span.from ? "before" : "during" };
  });
  return { key, employeeId, from: span.from, to: span.to,
    backOn: addDaysIso(span.to, 1), state, tasks,
    open: tasks.filter((x) => x.bookedTaskId === null && !x.waived &&
      x.backupId !== null).length };
}

/** What each seat sees: office everything, a manager their team. */
export function visibleAbsences(c: DeskCtx, all: readonly Absence[])
  : Absence[] {
  const v = c.viewer;
  if (v.readOnly) return [];
  if (isOffice(v)) return [...all];
  if (v.role === "manager") {
    return all.filter((a) => v.reports.has(a.employeeId));
  }
  return [];
}

export const mayOpen = (v: Viewer): boolean =>
  !v.readOnly && (isOffice(v) || v.role === "manager");

/** The tasks the backup would be briefed on, grouped by backup. */
export function briefOf(a: Absence): Map<string, CoverTask[]> {
  const out = new Map<string, CoverTask[]>();
  for (const t of a.tasks) {
    if (t.backupId === null || t.waived) continue;
    out.set(t.backupId, [...(out.get(t.backupId) ?? []), t]);
  }
  return out;
}
