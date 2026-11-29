import {
  endingChain,
  markAllowed,
  type ResignMark,
  type Step,
} from "./flow";
import type { DemoState } from "../demo/state";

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

export interface ResignSlice {
  resignations: Resignation[];
  resignMarks: ResignMark[];
  /** Counter for ids and seq: made in the reducer (StrictMode safe). */
  nextResign: number;
}

export type ResignDraft = Omit<Resignation, "id" | "reference">;

export type ResignAction =
  | { type: "resign-new"; draft: ResignDraft }
  | { type: "resign-mark"; mark: Omit<ResignMark, "seq"> }
  | { type: "resign-unmark"; target: string };

export const RESIGN_INITIAL: ResignSlice = { resignations: [],
  resignMarks: [], nextResign: 1 };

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

export function reduceResign(s: DemoState, a: ResignAction): DemoState {
  const n = s.nextResign;
  switch (a.type) {
    case "resign-new":
      return { ...s, resignations: [{ ...a.draft, id: `res-${n}`,
        reference: referenceOf(a.draft.sentOn, n) }, ...s.resignations],
      nextResign: n + 1 };
    case "resign-mark": {
      const c = chainFor(s, a.mark.target);
      if (c === null || !markAllowed(c, s.resignMarks, a.mark.target,
        a.mark)) return s;
      return { ...s, resignMarks: [...s.resignMarks, { ...a.mark, seq: n }],
        nextResign: n + 1 };
    }
    case "resign-unmark": {
      const last = [...s.resignMarks].reverse().find((m) =>
        m.target === a.target);
      return last === undefined ? s : { ...s,
        resignMarks: s.resignMarks.filter((m) => m !== last) };
    }
  }
}
