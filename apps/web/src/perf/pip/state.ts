import type { Role } from "../../demo/state";
import { isIsoDay, reviewDates } from "./schedule";
import { mayAnswer, mayManage, mayOpen, signBlock, type SignStep,
  type Who } from "./rules";

/**
 * Performance improvement plans. One slice: the plans and the next id.
 * Every change appends a dated line to the plan's own history, and a
 * sign-off is final: a plan that is signed takes no more change.
 */
export type PipOutcome = "met" | "extended" | "not-met";
export type PipStatus = "open" | "awaiting-signoff" | "signed";
export type PipEvent = "open" | "goal" | "review" | "ack" | "reply" |
  "close" | "sign-manager" | "sign-hr";

export interface PipGoal { id: number; title: string; measure: string;
  due: string }
export interface PipReview { id: number; due: string; heldOn: string | null;
  note: string }
export interface PipSignoff { step: SignStep; by: string; role: Role;
  on: string }
export interface PipHistory { at: string; by: string; kind: PipEvent;
  detail: string }

export interface PipPlan {
  id: number;
  employeeId: string;
  /** The line manager when the plan was opened (null: none). */
  managerId: string | null;
  openedBy: string;
  openedOn: string;
  startOn: string;
  reason: string;
  support: string[];
  goals: PipGoal[];
  reviews: PipReview[];
  ack: { on: string } | null;
  reply: { text: string; on: string } | null;
  outcome: PipOutcome | null;
  outcomeNote: string;
  closedOn: string | null;
  signoffs: PipSignoff[];
  history: PipHistory[];
}

export interface PipSlice {
  perfPlans: PipPlan[];
  nextPipPlan: number;
}

/** Every review meeting of a new plan: six, two weeks apart. */
export const REVIEW_COUNT = 6;
export const REVIEW_EVERY = 14;

/** Who acts and when (the demo's day). */
type Acts = Who & { at: string };

export type PipAction =
  | ({ type: "pip-open"; employeeId: string; managerId: string | null;
    reason: string; startOn: string; support: string[] } & Acts)
  | ({ type: "pip-goal-add"; planId: number; title: string;
    measure: string; due: string } & Acts)
  | ({ type: "pip-review-save"; planId: number; reviewId: number;
    heldOn: string | null; note: string } & Acts)
  | ({ type: "pip-ack"; planId: number } & Acts)
  | ({ type: "pip-reply"; planId: number; text: string } & Acts)
  | ({ type: "pip-signoff"; planId: number; step: SignStep } & Acts)
  | ({ type: "pip-close"; planId: number; outcome: PipOutcome;
    note: string } & Acts);

export const PIP_INITIAL: PipSlice = { perfPlans: [], nextPipPlan: 1 };

/** A plan's status, worked out from its outcome and sign-offs. */
export function pipStatus(p: PipPlan): PipStatus {
  if (p.signoffs.length >= 2) return "signed";
  return p.outcome === null ? "open" : "awaiting-signoff";
}

const OUTCOMES: readonly PipOutcome[] = ["met", "extended", "not-met"];

function log(p: PipPlan, a: Acts, kind: PipEvent, detail: string)
  : PipHistory[] {
  return [...p.history, { at: a.at, by: a.by, kind, detail }];
}

function openPlan<S extends PipSlice>(s: S,
  a: Extract<PipAction, { type: "pip-open" }>): S {
  const reason = a.reason.trim();
  if (!mayOpen(a.employeeId, a.managerId, a)) return s;
  if (reason === "" || !isIsoDay(a.startOn)) return s;
  const live = s.perfPlans.some((p) => p.employeeId === a.employeeId &&
    pipStatus(p) !== "signed");
  if (live) return s;
  const plan: PipPlan = {
    id: s.nextPipPlan, employeeId: a.employeeId, managerId: a.managerId,
    openedBy: a.by, openedOn: a.at, startOn: a.startOn, reason,
    support: a.support.map((x) => x.trim()).filter((x) => x !== ""),
    goals: [],
    reviews: reviewDates(a.startOn, REVIEW_COUNT, REVIEW_EVERY)
      .map((due, i) => ({ id: i + 1, due, heldOn: null, note: "" })),
    ack: null, reply: null, outcome: null, outcomeNote: "", closedOn: null,
    signoffs: [],
    history: [{ at: a.at, by: a.by, kind: "open", detail: "" }],
  };
  return { ...s, perfPlans: [...s.perfPlans, plan],
    nextPipPlan: s.nextPipPlan + 1 };
}

/** The plan after one action, or null when the action is refused. */
function changed(p: PipPlan, a: Exclude<PipAction, { type: "pip-open" }>)
  : PipPlan | null {
  switch (a.type) {
    case "pip-goal-add": {
      const title = a.title.trim();
      const measure = a.measure.trim();
      if (!mayManage(p, a) || p.outcome !== null) return null;
      if (title === "" || measure === "" || !isIsoDay(a.due)) return null;
      const goal = { id: p.goals.length + 1, title, measure, due: a.due };
      return { ...p, goals: [...p.goals, goal],
        history: log(p, a, "goal", title) };
    }
    case "pip-review-save": {
      const rev = p.reviews.find((r) => r.id === a.reviewId);
      if (rev === undefined || !mayManage(p, a) || p.outcome !== null)
        return null;
      if (a.heldOn !== null && (!isIsoDay(a.heldOn) || a.heldOn > a.at))
        return null;
      const reviews = p.reviews.map((r) => r.id === a.reviewId
        ? { ...r, heldOn: a.heldOn, note: a.note.trim() } : r);
      return { ...p, reviews, history: log(p, a, "review", rev.due) };
    }
    case "pip-ack":
      if (!mayAnswer(p, a) || p.ack !== null) return null;
      return { ...p, ack: { on: a.at }, history: log(p, a, "ack", "") };
    case "pip-reply": {
      const text = a.text.trim();
      if (!mayAnswer(p, a) || p.reply !== null || text === "") return null;
      return { ...p, reply: { text, on: a.at },
        history: log(p, a, "reply", "") };
    }
    case "pip-close": {
      const note = a.note.trim();
      if (!mayManage(p, a) || p.outcome !== null || note === "" ||
        !OUTCOMES.includes(a.outcome)) return null;
      return { ...p, outcome: a.outcome, outcomeNote: note, closedOn: a.at,
        history: log(p, a, "close", a.outcome) };
    }
    case "pip-signoff": {
      if (signBlock(p, a.step, a) !== null) return null;
      const kind: PipEvent = a.step === "manager" ? "sign-manager"
        : "sign-hr";
      const sign = { step: a.step, by: a.by, role: a.role, on: a.at };
      return { ...p, signoffs: [...p.signoffs, sign],
        history: log(p, a, kind, "") };
    }
  }
}

export function reducePip<S extends PipSlice>(s: S, a: PipAction): S {
  if (a.type === "pip-open") return openPlan(s, a);
  const p = s.perfPlans.find((x) => x.id === a.planId);
  if (p === undefined || pipStatus(p) === "signed") return s;
  const next = changed(p, a);
  if (next === null) return s;
  return { ...s, perfPlans: s.perfPlans.map((x) => x.id === p.id ? next
    : x) };
}
