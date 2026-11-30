import type { RankWeights } from "../../demo/recruiting-state";
import type { DemoState } from "../../demo/state";
import { liveEntries } from "../log";

/**
 * A requisition's ranking weights: how much each criterion counts, in
 * whole points that add up to 100, and the years of experience that
 * earn full marks. Defaults until HR or the General manager sets them
 * on the requisition; every change is a log entry (and a trail line).
 */

export type Criterion = "skills" | "years" | "education" | "interview";

export const CRITERIA: readonly Criterion[] = ["skills", "years",
  "education", "interview"];

export const DEFAULT_WEIGHTS: RankWeights = { skills: 40, years: 30,
  education: 15, interview: 15, targetYears: 5 };

export type WeightsProblem = "whole" | "sum" | "target";

/** null when the weights may be saved. */
export function weightsProblem(w: RankWeights): WeightsProblem | null {
  const each = CRITERIA.map((c) => w[c]);
  if (each.some((n) => !Number.isInteger(n) || n < 0 || n > 100)) {
    return "whole";
  }
  if (each.reduce((a, n) => a + n, 0) !== 100) return "sum";
  if (!Number.isInteger(w.targetYears) || w.targetYears < 1 ||
    w.targetYears > 30) {
    return "target";
  }
  return null;
}

export interface WeightsNow {
  weights: RankWeights;
  /** Who set them and when; null while the defaults apply. */
  set: { by: string; on: string } | null;
}

/** The weights in force on one requisition. */
export function weightsOf(s: Pick<DemoState, "recLog">,
  reqKey: string): WeightsNow {
  const last = liveEntries(s).filter((e) => e.op.kind === "rank-weights"
    && e.op.reqKey === reqKey).at(-1);
  if (last === undefined || last.op.kind !== "rank-weights") {
    return { weights: DEFAULT_WEIGHTS, set: null };
  }
  return { weights: last.op.weights, set: { by: last.by, on: last.on } };
}
