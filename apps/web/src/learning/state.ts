import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Scope } from "./types";

/**
 * Learning during the demo: one append-only log of what people did (an
 * assignment, a self-enrolment, a completion with its proof, a confirm
 * or a decline, a certificate, a reminder). Everything else is worked
 * out from the seed and this log (model.ts), so an undo is taking the
 * entry off. Its own slice: nothing here is a request for a decision
 * in HR's inbox, so "Waiting for a decision" never moves.
 */
interface Base {
  seq: number;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export type LearnEvent = Base & (
  | { kind: "assign"; courseIds: string[]; personIds: string[];
    scope: Scope; dueOn: string; pathId: string | null }
  | { kind: "enrol"; courseId: string }
  | { kind: "claim"; courseId: string; completedOn: string;
    score: number | null; proof: string; note: string }
  | { kind: "decide"; personId: string; courseId: string;
    decision: "confirm" | "decline"; note: string }
  | { kind: "cert"; personId: string; courseId: string | null;
    title: string; issuedOn: string; expiresOn: string | null;
    fileName: string }
  | { kind: "nudge"; personId: string; courseId: string });

type Drop<E> = E extends LearnEvent ? Omit<E, "seq"> : never;
export type LearnDraft = Drop<LearnEvent>;

export interface LearnSlice {
  learnLog: LearnEvent[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextLearn: number;
}

export type LearnAction =
  | { type: "learn-log"; event: LearnDraft }
  | { type: "learn-unlog"; seq: number };

export const LEARN_INITIAL: LearnSlice = { learnLog: [], nextLearn: 1 };

export function reduceLearn<S extends LearnSlice>(s: S, a: LearnAction): S {
  switch (a.type) {
    case "learn-log": {
      // A decline needs its reason (decline-reason.ts); it is kept trimmed.
      const ev = a.event;
      if (ev.kind === "decide" && ev.decision === "decline") {
        if (!isDeclineReason(ev.note)) return s;
        return { ...s, learnLog: [...s.learnLog, { ...ev,
          note: cleanReason(ev.note), seq: s.nextLearn } as LearnEvent],
        nextLearn: s.nextLearn + 1 };
      }
      return { ...s, learnLog: [...s.learnLog, { ...ev,
        seq: s.nextLearn } as LearnEvent], nextLearn: s.nextLearn + 1 };
    }
    case "learn-unlog":
      return s.learnLog.some((e) => e.seq === a.seq)
        ? { ...s, learnLog: s.learnLog.filter((e) => e.seq !== a.seq) }
        : s;
  }
}
