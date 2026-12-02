import {
  endingChain,
  markAllowed,
  progressOf,
  type ResignMark,
  type Step,
} from "./flow";
import type { DemoState } from "../demo/state";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";

/**
 * Resignations an employee sends (LEDGER 24at). One slice: the
 * requests, with the chain frozen at sending and the final letter text
 * kept with the request, and the marks made on them (a decision, a
 * decline, a withdrawal). The marks also carry the General manager's
 * sign-off of an ending HR recorded (the moves slice's `newEndings`),
 * so both ways in reach the same exit flow. Append only: a withdrawal
 * is a mark, and an undo takes the last mark off.
 */
export interface Resignation {
  id: string;
  /** "RES-2026-0001". */
  reference: string;
  employeeId: string;
  /** Who sent it (the person themselves). */
  by: string;
  sentOn: string;
  /** ISO, worked out from the notice rule when it was sent. */
  lastDay: string;
  noticeDays: number;
  /** ISO, when the final dues are due. */
  payBy: string;
  reason: string;
  /** The letter as sent: the prepared text, or the person's edit. */
  letter: string;
  /** True when the person changed the prepared wording. */
  edited: boolean;
  chain: Step[];
}

/**
 * An agreed change to the notice of a resignation (or of an ending HR
 * recorded): a shorter notice, or a different day notice starts.
 * Append only, the latest of a target wins, an undo takes the last one
 * off. `agreedBy` is the person who agreed it for the company.
 */
export interface NoticeChange {
  id: string;
  target: string;
  kind: "shorter" | "start";
  /** ISO, the day notice starts from. */
  noticeFrom: string;
  /** ISO, the agreed last working day. */
  lastDay: string;
  agreedBy: string;
  by: string;
  on: string;
  note: string;
}

export interface ResignSlice {
  resignations: Resignation[];
  resignMarks: ResignMark[];
  resignChanges: NoticeChange[];
  /** Counter for ids and seq: made in the reducer (StrictMode safe). */
  nextResign: number;
}

export type ResignDraft = Omit<Resignation, "id" | "reference">;

export type ResignAction =
  | { type: "resign-new"; draft: ResignDraft }
  | { type: "resign-mark"; mark: Omit<ResignMark, "seq"> }
  | { type: "resign-unmark"; target: string }
  | { type: "resign-change"; change: Omit<NoticeChange, "id"> }
  | { type: "resign-change-undo"; target: string };

export const RESIGN_INITIAL: ResignSlice = { resignations: [],
  resignMarks: [], resignChanges: [], nextResign: 1 };

/** "RES-2026-0001" from the counter (the year is the demo's own). */
export const referenceOf = (sentOn: string, n: number): string =>
  `RES-${sentOn.slice(0, 4)}-${String(n).padStart(4, "0")}`;

/** The chain a target follows: a request's own, or the General
 * manager's step for an ending HR recorded. Null for an unknown id. */
function chainFor(s: DemoState, target: string):
  { employeeId: string; chain: readonly Step[] } | null {
  const r = s.resignations.find((x) => x.id === target);
  if (r !== undefined) return { employeeId: r.employeeId, chain: r.chain };
  const e = s.newEndings.find((x) => x.id === target);
  return e === undefined ? null
    : { employeeId: e.employeeId, chain: endingChain(e.checkerId) };
}

/** May a change be recorded now: on a live resignation (waiting or
 * accepted), a last day not before the notice start. */
function changeAllowed(s: DemoState, c: Omit<NoticeChange, "id">):
  boolean {
  const k = chainFor(s, c.target);
  if (k === null || c.lastDay < c.noticeFrom) return false;
  const phase = progressOf(k.chain, s.resignMarks, c.target).phase;
  return phase === "waiting" || phase === "accepted";
}

export function reduceResign(s: DemoState, a: ResignAction): DemoState {
  const n = s.nextResign;
  switch (a.type) {
    case "resign-new":
      return { ...s, resignations: [{ ...a.draft, id: `res-${n}`,
        reference: referenceOf(a.draft.sentOn, n) }, ...s.resignations],
      nextResign: n + 1 };
    case "resign-mark": {
      // A decline keeps its reason in the mark's comment (decline-reason).
      const declined = a.mark.verdict === "declined";
      const c = chainFor(s, a.mark.target);
      if (c === null || (declined && !isDeclineReason(a.mark.comment)) ||
        !markAllowed(c, s.resignMarks, a.mark.target, a.mark)) return s;
      const mark = declined ? { ...a.mark,
        comment: cleanReason(a.mark.comment) } : a.mark;
      return { ...s, resignMarks: [...s.resignMarks, { ...mark, seq: n }],
        nextResign: n + 1 };
    }
    case "resign-change":
      return changeAllowed(s, a.change) ? { ...s, resignChanges: [
        ...s.resignChanges, { ...a.change, id: `chg-${n}` }],
      nextResign: n + 1 } : s;
    case "resign-change-undo": {
      const last = [...s.resignChanges].reverse().find((c) =>
        c.target === a.target);
      return last === undefined ? s : { ...s,
        resignChanges: s.resignChanges.filter((c) => c !== last) };
    }
    case "resign-unmark": {
      const last = [...s.resignMarks].reverse().find((m) =>
        m.target === a.target);
      return last === undefined ? s : { ...s,
        resignMarks: s.resignMarks.filter((m) => m !== last) };
    }
  }
}
