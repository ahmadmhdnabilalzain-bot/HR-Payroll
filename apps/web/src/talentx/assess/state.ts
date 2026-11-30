import type { Role } from "../../demo/state";
import { cardProblem, setProblem, validLink, type Question }
  from "./model";
import { worldOf } from "./derive";

/**
 * The log of interviews and assessments. One slice, append only: every
 * step names who, their role and the demo's date and has an undo (the
 * entry is marked undone, never removed). A refused step returns the
 * same state object, so no audit line is written for it.
 */
export type AssessOp =
  | { kind: "slot"; candidateId: string; interviewId?: string;
    startsAt: string; link: string; panelIds: string[] }
  | { kind: "link"; slotId: string; link: string }
  | { kind: "card"; slotId: string; interviewerId: string;
    ratings: Record<string, number>; notes: Record<string, string> }
  | { kind: "set"; title: string; questions: Question[] }
  | { kind: "assign"; setId: string; candidateId: string }
  | { kind: "answers"; assignId: string;
    answers: Record<string, string[]> }
  | { kind: "mark"; value: number };

export interface AssessEntry {
  seq: number;
  op: AssessOp;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface AssessSlice {
  assessLog: AssessEntry[];
  nextAssess: number;
}

export type AssessAction =
  | { type: "assess-do"; op: AssessOp; by: string; role: Role; at: string }
  | { type: "assess-undo"; seq: number; by: string; role: Role;
    at: string };

export const ASSESS_INITIAL: AssessSlice = { assessLog: [],
  nextAssess: 1 };

const STARTS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Why an op is refused for this person, or null. The reducer and the
 * screens both ask, so a button is never offered that would do nothing. */
export function refusal(s: Pick<AssessSlice, "assessLog">, op: AssessOp,
  by: string, role: Role): string | null {
  const w = worldOf(s.assessLog, true);
  if (op.kind === "card") {
    if (role !== "manager" || by !== op.interviewerId) return "who";
    const slot = w.slots.find((x) => x.id === op.slotId);
    if (slot === undefined || !slot.panelIds.includes(by)) return "panel";
    if (w.cards.some((c) => c.slotId === slot.id &&
      c.interviewerId === by)) return "once";
    return cardProblem(op.ratings) === null ? null : "rating";
  }
  if (role !== "hr") return "who";
  switch (op.kind) {
    case "slot":
      return !STARTS.test(op.startsAt) || op.panelIds.length === 0 ||
        op.candidateId === "" ||
        (op.link !== "" && validLink(op.link) === null) ? "slot" : null;
    case "link": {
      const slot = w.slots.find((x) => x.id === op.slotId);
      return slot === undefined || validLink(op.link) === null ||
        slot.link === op.link.trim() ? "link" : null;
    }
    case "set":
      return setProblem(op.title, op.questions);
    case "assign":
      return !w.sets.some((x) => x.id === op.setId) ||
        op.candidateId === "" || w.assigns.some((a) =>
          a.setId === op.setId && a.candidateId === op.candidateId)
        ? "assign" : null;
    case "answers": {
      const a = w.assigns.find((x) => x.id === op.assignId);
      const set = a === undefined ? undefined
        : w.sets.find((x) => x.id === a.setId);
      if (a === undefined || set === undefined || a.answers !== null) {
        return "answers";
      }
      const ok = set.questions.every((q) => {
        const got = op.answers[q.id] ?? [];
        return got.every((o) => q.options.some((x) => x.id === o)) &&
          (q.multiple || got.length <= 1);
      });
      return ok ? null : "answers";
    }
    case "mark":
      return Number.isInteger(op.value) && op.value >= 1 &&
        op.value <= 100 ? null : "mark";
  }
}

/** May this person take this entry back, and is it safe to? */
export function undoProblem(s: Pick<AssessSlice, "assessLog">, seq: number,
  by: string, role: Role): string | null {
  const e = s.assessLog.find((x) => x.seq === seq);
  if (e === undefined || e.undone) return "gone";
  if (role !== "hr" && by !== e.by) return "who";
  const live = s.assessLog.filter((x) => !x.undone && x.seq > seq);
  const w = worldOf(s.assessLog, true);
  if (e.op.kind === "slot" && w.cards.some((c) =>
    c.slotId === `slot-${seq}`)) return "used";
  if (e.op.kind === "set" && w.assigns.some((a) =>
    a.setId === `set-${seq}`)) return "used";
  if (e.op.kind === "assign" && live.some((x) =>
    x.op.kind === "answers" && x.op.assignId === `asg-${seq}`)) {
    return "used";
  }
  return null;
}

export function reduceAssess<S extends AssessSlice>(s: S,
  a: AssessAction): S {
  if (a.type === "assess-do") {
    if (refusal(s, a.op, a.by, a.role) !== null) return s;
    return { ...s, nextAssess: s.nextAssess + 1,
      assessLog: [...s.assessLog, { seq: s.nextAssess, op: a.op,
        by: a.by, role: a.role, at: a.at, undone: false }] };
  }
  if (undoProblem(s, a.seq, a.by, a.role) !== null) return s;
  return { ...s, assessLog: s.assessLog.map((e) =>
    e.seq === a.seq ? { ...e, undone: true } : e) };
}
