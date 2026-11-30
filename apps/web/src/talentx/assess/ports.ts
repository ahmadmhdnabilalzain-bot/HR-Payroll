import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { candViews } from "../../recruiting/log";
import { rightsOf } from "./access";
import { bundleFor, worldFor, type CandidateBundle } from "./results";

/**
 * What a future recruiting panel can show about a candidate: interview
 * slots with their meeting links, scorecard averages and spreads, and
 * assessment scores. Null while the feature is off, when the candidate
 * does not exist, or when this seat may not open the candidate (IT and
 * the employee never may). It holds no nationality, pay expectation or
 * contact detail, so it is safe for every seat that gets it.
 */
export function candidateExtras(d: DemoData, s: DemoState, candId: string)
  : CandidateBundle | null {
  if (!s.talentOn.assess) return null;
  const cand = candViews(d, s).find((c) => c.id === candId);
  if (cand === undefined) return null;
  const w = worldFor(s);
  if (!rightsOf(d, s, cand, w.slots).open) return null;
  return bundleFor(w, candId);
}
