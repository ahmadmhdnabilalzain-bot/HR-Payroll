import {
  LANDING_DONE_SEED,
  LANDING_OWNER_WORD,
  LANDING_STEPS,
  LANDING_WINDOW_DAYS,
  PLANNED_STARTERS,
  type LandingOwner,
  type LandingStep,
} from "../data";
import { personFor } from "../../demo/time-off";
import { addDaysIso, daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, type DeskSlice } from "../log";

export const IDEA = "desk-landing";

/** One new starter: on the staff list, or an accepted offer. */
export interface Hire {
  /** The staff id, or the planned starter's key. */
  key: string;
  name: string;
  role: string;
  departmentId: string;
  managerId: string;
  startOn: string;
  /** The staff record, or null before the person is on the list. */
  personId: string | null;
}

export type StepState = "done" | "overdue" | "soon" | "later";

export interface StepRow {
  step: LandingStep;
  dueOn: string;
  ownerWord: string;
  /** Who gets the task when someone books the step. */
  assigneeId: string;
  state: StepState;
  doneOn: string | null;
  /** The task a person booked for it, or null. */
  taskId: string | null;
}

export interface Plan {
  hire: Hire;
  rows: StepRow[];
  done: number;
  overdue: number;
  soon: number;
  next: StepRow | null;
}

export const SOON_DAYS = 7;

/** Who is new: staff who started inside the window, then the planned
 * starters. A planned starter drops off once a staff record of the
 * same name exists. */
export function hiresOf(c: DeskCtx): Hire[] {
  const from = addDaysIso(c.asOf, -LANDING_WINDOW_DAYS);
  const staff = c.staff.filter((p) => p.joinedOn >= from &&
    p.joinedOn <= c.asOf).map((p): Hire => ({ key: p.id, name: p.name.en,
    role: p.role.en, departmentId: p.departmentId, managerId: p.approverId,
    startOn: p.joinedOn, personId: p.id }));
  const known = new Set(c.everyone.map((p) => p.name.en));
  const planned = PLANNED_STARTERS.filter((x) => !known.has(x.name))
    .map((x): Hire => ({ key: x.key, name: x.name, role: x.role,
      departmentId: x.departmentId, managerId: x.managerId,
      startOn: x.startOn, personId: null }));
  return [...staff, ...planned].sort((a, b) =>
    a.startOn.localeCompare(b.startOn) || a.key.localeCompare(b.key));
}

/** The people each seat may see: office all, a line manager their own
 * team's, a person their own plan; IT, the chairman's read-only seat and
 * anyone else none. */
export function visibleHires(c: DeskCtx, all: readonly Hire[]): Hire[] {
  const v = c.viewer;
  if (v.readOnly || v.role === "it") return [];
  if (isOffice(v)) return [...all];
  return all.filter((h) => h.personId === v.me ||
    (v.role === "manager" && (h.managerId === v.me ||
      (h.personId !== null && v.reports.has(h.personId)))));
}

/**
 * The branch manager seat (a manager by role) manages no new starter's
 * line, so its page would only ever say "nobody new": it is refused as
 * "not available", as the other desk pages refuse a seat they are not
 * for.
 */
export const mayOpen = (v: Viewer): boolean =>
  !v.readOnly && v.role !== "it" && !v.grants.includes("branch_manager");

/** May this person tick, book or undo a step of the hire's plan? */
export function mayAct(v: Viewer, h: Hire, owner: LandingOwner): boolean {
  if (v.readOnly) return false;
  if (isOffice(v)) return true;
  if (v.role === "manager") return h.managerId === v.me ||
    (h.personId !== null && v.reports.has(h.personId));
  return owner === "hire" && h.personId === v.me;
}

function assigneeOf(c: DeskCtx, h: Hire, owner: LandingOwner): string {
  switch (owner) {
    case "hr":
    case "pro": return personFor(c.d, "hr");
    case "it": return personFor(c.d, "it");
    case "manager": return h.managerId;
    case "hire": return h.personId ?? h.managerId;
  }
}

export function planOf(c: DeskCtx, s: DeskSlice, h: Hire): Plan {
  const done = new Map<string, string>(
    (LANDING_DONE_SEED[h.key] ?? []).map((x) => [x.stepId, x.on]));
  for (const e of entriesOf(s, IDEA, "step-done")) {
    if (e.ref === h.key) done.set(String(e.data["stepId"]), e.on);
  }
  const rows = LANDING_STEPS.map((step): StepRow => {
    const dueOn = addDaysIso(h.startOn, step.offset);
    const doneOn = done.get(step.id) ?? null;
    const left = daysBetweenIso(c.asOf, dueOn);
    const taskId = entriesOf(s, IDEA, "step-book").filter((e) =>
      e.ref === h.key && e.data["stepId"] === step.id)
      .at(-1)?.data["taskId"];
    return { step, dueOn, ownerWord: LANDING_OWNER_WORD[step.owner],
      assigneeId: assigneeOf(c, h, step.owner), doneOn,
      taskId: taskId === undefined ? null : String(taskId),
      state: doneOn !== null ? "done" : left < 0 ? "overdue"
        : left <= SOON_DAYS ? "soon" : "later" };
  });
  const open = rows.filter((r) => r.state !== "done");
  return { hire: h, rows, done: rows.length - open.length,
    overdue: rows.filter((r) => r.state === "overdue").length,
    soon: rows.filter((r) => r.state === "soon").length,
    next: open.sort((a, b) => a.dueOn.localeCompare(b.dueOn))[0] ?? null };
}

export const STATE_WORD: Record<StepState, string> = { done: "Done",
  overdue: "Late", soon: "Due this week", later: "Later" };

/** The words for the first screen of a plan, plain and short. */
export function progressWord(p: Plan): string {
  const n = p.rows.length;
  const late = p.overdue === 0 ? "" : `, ${String(p.overdue)} late`;
  return `${String(p.done)} of ${String(n)} steps done${late}`;
}
