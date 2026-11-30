import type { InterviewStage } from "../../demo/data/hiring-types";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { rightsFor } from "../access";
import { candViews, intViews, type CandView, type IntView } from "../log";
import { rankReqs } from "../rank/view";
import type { ReqView } from "../reqs";

/**
 * What the slots screen lists. Pure. A candidate may be booked while
 * applied, in screening or at interview on an open requisition the
 * viewer may rank; the booked list is every interview still to happen
 * that the viewer may open (a manager: their own requisitions' and the
 * ones they sit on).
 */

export interface Bookable {
  cand: CandView;
  req: ReqView;
  stages: InterviewStage[];
}

const STAGES = new Set(["applied", "screening", "interview"]);

export function bookable(d: DemoData, s: DemoState): Bookable[] {
  const reqs = rankReqs(d, s).filter((r) => r.status === "open");
  return candViews(d, s).flatMap((c): Bookable[] => {
    const req = reqs.find((r) => r.key === c.requisitionId);
    if (req === undefined || !STAGES.has(c.stageNow)) return [];
    const stages = d.hiring.stages(req.hiringManagerId);
    return stages.length === 0 ? [] : [{ cand: c, req, stages }];
  });
}

export interface BookedRow { iv: IntView; cand: CandView }

export function bookedRows(d: DemoData, s: DemoState): BookedRow[] {
  const cands = candViews(d, s);
  return intViews(d, s).flatMap((iv): BookedRow[] => {
    const cand = cands.find((c) => c.id === iv.candidateId);
    if (iv.status !== "booked" || cand === undefined ||
      !rightsFor(d, s, cand).open) {
      return [];
    }
    return [{ iv, cand }];
  }).sort((a, b) => a.iv.iso < b.iv.iso ? -1 : a.iv.iso > b.iv.iso ? 1
    : a.iv.time < b.iv.time ? -1 : a.iv.time > b.iv.time ? 1
      : a.iv.id < b.iv.id ? -1 : 1);
}
