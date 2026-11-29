import { isBehind, pctOf } from "./math";

/**
 * The at-risk detector, pure. A key result is at risk when it is
 * behind the expected line, has had no check-in for STALE_DAYS, or its
 * owner is on leave today. A finished key result and a closed cycle are
 * never at risk. The owner's own confidence is kept beside the result,
 * never replaced by it.
 */

/** No check-in for this many days: at risk. */
export const STALE_DAYS = 14;
/** No check-in for this many days: the weekly nudge is due. */
export const NUDGE_DAYS = 7;

export type RiskReason = "behind" | "stale" | "away";

/** done: reached; short: cycle closed below target. */
export type KrStatus = "done" | "on-track" | "at-risk" | "short";

export interface RiskInput {
  /** 0..1, the key result's own progress. */
  progress: number;
  /** 0..1, the cycle's expected line today. */
  expected: number;
  /** Days since the last check-in (0 for live data). */
  daysSince: number;
  /** The owner is on booked leave today. */
  ownerAway: boolean;
  /** The cycle is closed. */
  closed: boolean;
}

export const isDone = (progress: number): boolean => pctOf(progress) >= 100;

export function riskReasons(i: RiskInput): RiskReason[] {
  if (isDone(i.progress) || i.closed) return [];
  const out: RiskReason[] = [];
  if (isBehind(i.progress, i.expected)) out.push("behind");
  if (i.daysSince >= STALE_DAYS) out.push("stale");
  if (i.ownerAway) out.push("away");
  return out;
}

export function statusOf(i: RiskInput): KrStatus {
  if (isDone(i.progress)) return "done";
  if (i.closed) return "short";
  return riskReasons(i).length > 0 ? "at-risk" : "on-track";
}

/** The weekly check-in is due (and the key result is still open). */
export const checkInDue = (i: Pick<RiskInput, "daysSince" | "closed" |
  "progress">): boolean => !i.closed && !isDone(i.progress) &&
  i.daysSince >= NUDGE_DAYS;

/** One reason in words, with the numbers that caused it. */
export function reasonText(r: RiskReason, i: RiskInput): string {
  switch (r) {
    case "behind": return `Behind: ${pctOf(i.progress)}% done against ` +
      `about ${pctOf(i.expected)}% expected by now.`;
    case "stale": return `No check-in for ${i.daysSince} days.`;
    case "away": return "The owner is on leave today.";
  }
}

/** An objective is at risk when it is behind, or half of its weight is. */
export function objectiveAtRisk(progress: number, expected: number,
  kids: readonly { status: KrStatus; weight: number }[]): boolean {
  if (kids.length > 0 && kids.every((k) => k.status === "done")) {
    return false;
  }
  const total = kids.reduce((a, k) => a + Math.max(0, k.weight), 0);
  const risky = kids.filter((k) => k.status === "at-risk")
    .reduce((a, k) => a + Math.max(0, k.weight), 0);
  return isBehind(progress, expected) || (total > 0 && risky * 2 >= total);
}
