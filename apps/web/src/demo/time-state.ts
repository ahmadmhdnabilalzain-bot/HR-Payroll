/**
 * Time decisions made during the demo (WP5): overtime accepted or
 * declined, a crew's overtime, and device punches matched to a person.
 * Each carries who did it; undo removes it. Lives in the one demo
 * store (state.tsx), appended like leave-state.ts.
 */
import { cleanReason, isDeclineReason } from "./decline-reason";

export type TimeVerdict = "accept" | "decline";

export interface TimeDecision {
  verdict: TimeVerdict;
  /** The person who decided (their role and the date are shown). */
  by: string;
  /** The reason a decline was given with; null for an accept. */
  reason: string | null;
}

export interface TimeSlice {
  /** Claim or crew request id to the decision made for it. */
  timeDecided: Record<string, TimeDecision>;
  /** Unmatched punch id to the employee it was matched to. */
  punchMatched: Record<string, string>;
}

export type TimeAction =
  | { type: "time-decide"; id: string; verdict: "accept"; by: string }
  | { type: "time-decide"; id: string; verdict: "decline"; by: string;
    reason: string }
  | { type: "time-undo"; id: string }
  | { type: "punch-match"; id: string; employeeId: string }
  | { type: "punch-unmatch"; id: string };

export const TIME_INITIAL: TimeSlice = { timeDecided: {},
  punchMatched: {} };

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

export function reduceTime<S extends TimeSlice>(s: S, a: TimeAction): S {
  switch (a.type) {
    case "time-decide": {
      // The one rule for a decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      const made: TimeDecision = a.verdict === "accept"
        ? { verdict: "accept", by: a.by, reason: null }
        : { verdict: "decline", by: a.by, reason: cleanReason(a.reason) };
      return { ...s, timeDecided: { ...s.timeDecided, [a.id]: made } };
    }
    case "time-undo":
      return { ...s, timeDecided: without(s.timeDecided, a.id) };
    case "punch-match":
      return { ...s, punchMatched: { ...s.punchMatched,
        [a.id]: a.employeeId } };
    case "punch-unmatch":
      return { ...s, punchMatched: without(s.punchMatched, a.id) };
  }
}
