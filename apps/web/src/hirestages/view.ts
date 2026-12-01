import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { hireplusOn } from "../hireplus/mirror";
import { candViews, type CandView } from "../recruiting/log";
import { reqByKey, reqViews } from "../recruiting/reqs";
import { placesOf, setsOf, stageOf, type Stage } from "./model";
import { mayShowColumns } from "./access";

/**
 * The custom stage set a requisition's pipeline shows, or null for the
 * standard columns. Both switches must be on, the viewer must be allowed
 * the columns, and the job must have a set (HR starts one).
 */
export function customFor(d: DemoData, s: DemoState, reqKey: string)
  : Stage[] | null {
  if (!s.hireOn.stages || !hireplusOn("stages")) return null;
  const r = reqByKey(d, s, reqKey);
  if (r === null) return null;
  const me = personFor(d, s.role);
  const own = r.hiringManagerId === me || r.request.raisedById === me;
  if (!mayShowColumns(s.role, own)) return null;
  return setsOf(s.stageLog)[r.jobKey] ?? null;
}

/** Candidates per custom stage for one job (HR's editor counts them
 * before a stage can be removed). Closed candidates count nowhere. */
export function occupancyOf(d: DemoData, s: DemoState, jobKey: string,
  stages: readonly Stage[]): Record<string, number> {
  const places = placesOf(s.stageLog);
  const jobOf = new Map(reqViews(d, s).map((r) => [r.key, r.jobKey]));
  const out: Record<string, number> = {};
  for (const c of candViews(d, s)) {
    if (jobOf.get(c.requisitionId) !== jobKey) continue;
    const at = stageOf(c, places, stages);
    if (at !== null) out[at] = (out[at] ?? 0) + 1;
  }
  return out;
}

/** The candidates of one custom column, in the order the board shows. */
export const inStage = (cands: readonly CandView[],
  places: ReadonlyMap<string, string>, stages: readonly Stage[],
  id: string): CandView[] => cands.filter((c) =>
  stageOf(c, places, stages) === id);
