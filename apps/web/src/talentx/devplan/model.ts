import { PLAN_SKILL_IDS } from "./skills";
import type { Role } from "../../demo/state";

/**
 * Development plans (talent extra `devplan`), pure. One plan per person:
 * goals, skills to grow, dated actions, check-ins and a sign-off by the
 * line manager and by the employee. Everything entered is one event in
 * an append-only log; the plans are replayed from the seed and the events
 * that were not taken back. A signed agreement is final: once both have
 * signed, later changes are new events, never edits to the signatures.
 * No pay is held or shown here.
 */
export type Stage = "draft" | "awaiting-employee" | "awaiting-manager" |
  "signed" | "in-progress";
export type GoalStatus = "not-started" | "on-track" | "behind" | "done";
export type ActionType = "course" | "mentoring" | "stretch";
export type ActionStatus = "planned" | "under-way" | "done";
export type CheckStatus = "on-track" | "behind" | "done";
export type Level = 1 | 2 | 3 | 4;

export const GOAL_STATUSES: readonly GoalStatus[] = ["not-started",
  "on-track", "behind", "done"];
export const ACTION_TYPES: readonly ActionType[] = ["course", "mentoring",
  "stretch"];
export const ACTION_STATUSES: readonly ActionStatus[] = ["planned",
  "under-way", "done"];
export const CHECK_STATUSES: readonly CheckStatus[] = ["on-track", "behind",
  "done"];
export const LEVELS: readonly Level[] = [1, 2, 3, 4];

export interface Stamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

/** Who acts: the signed-in person, their role, and the line manager of
 * the person the step concerns (null when they have none). */
export interface Who {
  me: string;
  role: Role;
  approverId: string | null;
}

export type Signer = "manager" | "employee";

export type Payload =
  | { kind: "open"; personId: string }
  | { kind: "goal"; personId: string; title: string; measure: string;
    target: string }
  | { kind: "goal-status"; personId: string; goalId: string;
    status: GoalStatus }
  | { kind: "action"; personId: string; type: ActionType; title: string;
    provider: string; start: string; due: string }
  | { kind: "action-status"; personId: string; actionId: string;
    status: ActionStatus }
  | { kind: "skill"; personId: string; skillId: string; level: Level }
  | { kind: "checkin"; personId: string; note: string; status: CheckStatus;
    goalId: string | null }
  | { kind: "sign"; personId: string; who: Signer };

export interface DevEvent {
  id: string;
  stamp: Stamp;
  p: Payload;
  undone: boolean;
}

export interface Goal {
  id: string;
  title: string;
  measure: string;
  /** ISO date. */
  target: string;
  status: GoalStatus;
}

export interface Action {
  id: string;
  type: ActionType;
  title: string;
  provider: string;
  start: string;
  due: string;
  status: ActionStatus;
}

export interface SkillGrow {
  id: string;
  skillId: string;
  level: Level;
}

export interface CheckIn {
  id: string;
  /** ISO date the check-in was recorded. */
  on: string;
  by: string;
  note: string;
  status: CheckStatus;
  goalId: string | null;
}

export interface Sign {
  by: string;
  /** ISO date. */
  on: string;
}

export interface Plan {
  personId: string;
  openedBy: Stamp;
  goals: Goal[];
  actions: Action[];
  skills: SkillGrow[];
  checks: CheckIn[];
  manager: Sign | null;
  employee: Sign | null;
}

export interface View {
  plans: Plan[];
}

export const EMPTY_VIEW: View = { plans: [] };

/** Both sign-offs are in: the agreement is final. */
export const locked = (p: Plan): boolean => p.manager !== null &&
  p.employee !== null;

export function stageOf(p: Plan): Stage {
  if (locked(p)) return p.checks.length > 0 ? "in-progress" : "signed";
  if (p.manager !== null) return "awaiting-employee";
  if (p.employee !== null) return "awaiting-manager";
  return "draft";
}

/** A seat may open the plan pages at all: not IT, and not a read-only
 * seat (the chairman's board, the auditor), which lists no plan area. */
export function seatMayOpen(s: { role: Role; readOnly: boolean }): boolean {
  return s.role !== "it" && s.readOnly !== true;
}

/** Only HR and the General manager see every plan; a line manager sees
 * their own reports' plans; an employee sees their own; IT sees none. */
export function canSeePlan(w: Who, personId: string): boolean {
  switch (w.role) {
    case "hr":
    case "gm": return true;
    case "manager": return w.me === personId || w.approverId === w.me;
    case "employee": return w.me === personId;
    case "it": return false;
  }
}

/** HR, the General manager and the line manager write a plan. */
export function canEditPlan(w: Who): boolean {
  return w.role === "hr" || w.role === "gm" ||
    (w.role === "manager" && w.approverId === w.me);
}

/** The line manager signs for the manager side; the employee signs for
 * their own side. Nobody signs for someone else. */
export function canSign(w: Who, personId: string, who: Signer): boolean {
  if (who === "manager") return w.approverId !== null &&
    w.approverId === w.me;
  return w.me === personId;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
/** A real calendar day, written ISO (no Date object: the demo clock). */
export function isDay(s: string): boolean {
  const m = ISO.exec(s);
  if (m === null) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1) return false;
  const last = [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30,
    31][mo - 1]!;
  return d <= last;
}
const leap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) ||
  y % 400 === 0;

const has = (t: string): boolean => t.trim() !== "";

export function planOf(v: View, personId: string): Plan | undefined {
  return v.plans.find((p) => p.personId === personId);
}

/** Why a step cannot be taken against this picture, or null. */
export function refusal(v: View, p: Payload, w: Who): string | null {
  const plan = planOf(v, p.personId);
  if (p.kind === "open") {
    if (plan !== undefined) return "already-open";
    return canEditPlan(w) ? null : "not-allowed";
  }
  if (plan === undefined) return "no-plan";
  if (p.kind === "sign") {
    if (!canSign(w, p.personId, p.who)) return "not-allowed";
    return plan[p.who === "manager" ? "manager" : "employee"] !== null
      ? "already-signed" : null;
  }
  if (!canEditPlan(w)) return "not-allowed";
  switch (p.kind) {
    case "goal":
      return !has(p.title) ? "title" : !has(p.measure) ? "measure"
        : !isDay(p.target) ? "date" : null;
    case "action":
      return !ACTION_TYPES.includes(p.type) ? "type"
        : !has(p.title) ? "title" : !has(p.provider) ? "provider"
          : !isDay(p.start) || !isDay(p.due) ? "date"
            : p.due < p.start ? "dates" : null;
    case "skill":
      return !PLAN_SKILL_IDS.includes(p.skillId) ? "skill"
        : plan.skills.some((s) => s.skillId === p.skillId)
          ? "already-skill"
          : !LEVELS.includes(p.level) ? "level" : null;
    case "goal-status": {
      const g = plan.goals.find((x) => x.id === p.goalId);
      return g === undefined ? "no-goal"
        : !GOAL_STATUSES.includes(p.status) ? "status"
          : g.status === p.status ? "no-change" : null;
    }
    case "action-status": {
      const a = plan.actions.find((x) => x.id === p.actionId);
      return a === undefined ? "no-action"
        : !ACTION_STATUSES.includes(p.status) ? "status"
          : a.status === p.status ? "no-change" : null;
    }
    case "checkin":
      return !locked(plan) ? "not-agreed"
        : !has(p.note) ? "note"
          : !CHECK_STATUSES.includes(p.status) ? "status"
            : p.goalId !== null && !plan.goals.some((g) =>
              g.id === p.goalId) ? "no-goal" : null;
  }
}

/** Why a step cannot be taken back, or null. A signed agreement, and a
 * plan with steps in it, cannot be removed by taking back its opening. */
export function undoRefusal(v: View, log: readonly DevEvent[], id: string,
  w: Who): string | null {
  const e = log.find((x) => x.id === id);
  if (e === undefined || e.undone) return "gone";
  const plan = planOf(v, e.p.personId);
  if (plan === undefined) return "gone";
  if (locked(plan)) return "locked";
  if (e.p.kind === "sign") {
    return canSign(w, e.p.personId, e.p.who) ? null : "not-allowed";
  }
  if (!canEditPlan(w)) return "not-allowed";
  if (e.p.kind === "open" && (plan.goals.length + plan.actions.length +
    plan.skills.length + plan.checks.length) > 0) return "has-steps";
  return null;
}

/** The picture now: replay the seed (when given) and then the events
 * that were not taken back, oldest first. An event whose target is gone
 * (its plan was taken back, its goal was not) is left out. */
export function replay(seed: readonly DevEvent[],
  log: readonly DevEvent[]): View {
  const live = [...seed, ...[...log].reverse()].filter((e) => !e.undone);
  const plans = new Map<string, Plan>();
  for (const e of live) apply(plans, e);
  return { plans: [...plans.values()] };
}

function apply(plans: Map<string, Plan>, e: DevEvent): void {
  const p = e.p;
  if (p.kind === "open") {
    if (!plans.has(p.personId)) {
      plans.set(p.personId, { personId: p.personId, openedBy: e.stamp,
        goals: [], actions: [], skills: [], checks: [], manager: null,
        employee: null });
    }
    return;
  }
  const plan = plans.get(p.personId);
  if (plan === undefined) return;
  switch (p.kind) {
    case "goal":
      plan.goals.push({ id: e.id, title: p.title, measure: p.measure,
        target: p.target, status: "not-started" });
      return;
    case "goal-status": {
      const g = plan.goals.find((x) => x.id === p.goalId);
      if (g !== undefined) g.status = p.status;
      return;
    }
    case "action":
      plan.actions.push({ id: e.id, type: p.type, title: p.title,
        provider: p.provider, start: p.start, due: p.due,
        status: "planned" });
      return;
    case "action-status": {
      const a = plan.actions.find((x) => x.id === p.actionId);
      if (a !== undefined) a.status = p.status;
      return;
    }
    case "skill":
      plan.skills.push({ id: e.id, skillId: p.skillId, level: p.level });
      return;
    case "checkin":
      if (p.goalId !== null && !plan.goals.some((g) => g.id === p.goalId)) {
        return;
      }
      plan.checks.push({ id: e.id, on: e.stamp.on, by: e.stamp.by,
        note: p.note, status: p.status, goalId: p.goalId });
      return;
    case "sign": {
      const slot = p.who === "manager" ? "manager" : "employee";
      if (plan[slot] === null) {
        plan[slot] = { by: e.stamp.by, on: e.stamp.on };
      }
      return;
    }
  }
}

/** The earliest open action with its due date, or null. */
export function nextAction(p: Plan): Action | null {
  return p.actions.filter((a) => a.status !== "done")
    .sort((x, y) => x.due.localeCompare(y.due))[0] ?? null;
}
