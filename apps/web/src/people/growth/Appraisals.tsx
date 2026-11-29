import { Cycle } from "../appraisal/Cycle";

/**
 * P60, Appraisals and cycles: one cycle as a record (the open annual
 * cycle first, the others one click away), with its stages, reviews,
 * calibration, outcomes, reports and setup. HR and the General manager;
 * the work itself is in people/appraisal/.
 */
export function Appraisals(p: { cycleId?: string | undefined;
  tab?: string | undefined }) {
  return <Cycle cycleId={p.cycleId} tab={p.tab} />;
}
