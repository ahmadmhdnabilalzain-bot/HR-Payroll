import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Job lease and schedule tuning. None of this is law: these are the
 * engine's own operating limits, kept here so a company can override
 * them and the trace can show where each number came from.
 */
const JOBS: Record<string, RuleParam> = {
  jobLeaseDefaultSeconds: conv(120),
  jobLeaseMinSeconds: conv(2),
  jobLeaseMaxSeconds: conv(900),
  // The heartbeat renews the lease this many times per lease length.
  jobHeartbeatsPerLease: conv(4),
  jobBudgetDefaultMinutes: conv(10),
  jobBudgetMaxMinutes: conv(60),
  // A daily job that never ran starts only this long after its slot.
  jobFirstRunGraceMinutes: conv(120),
  jobRetryFirstMinutes: conv(30),
  jobRetryMaxMinutes: conv(240),
  // Daily slots are read in this fixed offset from UTC (no daylight
  // saving), in minutes.
  jobScheduleUtcOffsetMinutes: conv(240),
};

export const JOBS_PACKS: readonly RulePack[] = deepFreeze([{
  id: "engine-jobs",
  version: "2026-11-30",
  effectiveFrom: "2026-11-30",
  effectiveTo: null,
  params: JOBS,
}]);
