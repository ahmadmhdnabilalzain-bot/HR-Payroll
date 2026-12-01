import { minGroupOf } from "../../intel/people/data";
import type { Poll, PollPhase, PollVote } from "./types";

/**
 * Polls, pure: phase, the group-size rule for results, and who may see
 * them. The rule is the one the survey builder uses (`minGroupOf`).
 */

export function pollPhase(p: Poll, today: string): PollPhase {
  if (p.status === "draft") return "draft";
  if (today < p.opensOn) return "scheduled";
  return p.closedNow || today > p.closesOn ? "closed" : "open";
}

/** Votes counted: the total, and the count for each option in order. */
export interface PollResults {
  total: number;
  /** Enough people have voted to show anything. */
  shown: boolean;
  min: number;
  counts: { option: string; n: number }[] | null;
}

export function pollResults(p: Poll, votes: readonly PollVote[]):
  PollResults {
  const min = minGroupOf(p.minGroup);
  const total = votes.length;
  const shown = total >= min;
  if (!shown) return { total, shown, min, counts: null };
  const picked = votes.flatMap((v) => v.choice);
  return { total, shown, min, counts: p.options.map((option) => ({
    option, n: picked.filter((x) => x === option).length })) };
}

export interface Viewer {
  me: string;
  /** HR and the General manager see results of every poll. */
  reader: boolean;
}

/** Results are for HR and the General manager, the author, and (if the
 * poll shares with voters) people who have voted. */
export function canSeeResults(p: Poll, v: Viewer, voted: boolean): boolean {
  if (v.reader || p.createdBy === v.me) return true;
  return p.shareWith === "voters" && voted;
}

/** The choice is well formed for the poll's kind and its options. */
export function choiceValid(p: Poll, choice: readonly string[]): boolean {
  const unique = new Set(choice).size === choice.length;
  if (!unique || choice.some((c) => !p.options.includes(c))) return false;
  return p.kind === "single" ? choice.length === 1 : choice.length >= 1;
}
