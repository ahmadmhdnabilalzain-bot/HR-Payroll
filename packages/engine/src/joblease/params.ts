import { JOBS_PACKS } from "../rules/jobs-pack";
import { requireParam } from "../rules/select";
import { selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";

export type JobParams = {
  leaseDefaultSeconds: number;
  leaseMinSeconds: number;
  leaseMaxSeconds: number;
  heartbeatsPerLease: number;
  budgetDefaultMinutes: number;
  budgetMaxMinutes: number;
  firstRunGraceMinutes: number;
  retryFirstMinutes: number;
  retryMaxMinutes: number;
  utcOffsetMinutes: number;
};

/** Reads the job tuning from the rule pack in force on a date. */
export function jobParams(
  onDate: string,
  overrides?: Record<string, ParamValue>,
): JobParams {
  const pack = selectPack(JOBS_PACKS, onDate);
  const n = (key: string): number =>
    Number(requireParam(pack, key, overrides).value);
  return {
    leaseDefaultSeconds: n("jobLeaseDefaultSeconds"),
    leaseMinSeconds: n("jobLeaseMinSeconds"),
    leaseMaxSeconds: n("jobLeaseMaxSeconds"),
    heartbeatsPerLease: n("jobHeartbeatsPerLease"),
    budgetDefaultMinutes: n("jobBudgetDefaultMinutes"),
    budgetMaxMinutes: n("jobBudgetMaxMinutes"),
    firstRunGraceMinutes: n("jobFirstRunGraceMinutes"),
    retryFirstMinutes: n("jobRetryFirstMinutes"),
    retryMaxMinutes: n("jobRetryMaxMinutes"),
    utcOffsetMinutes: n("jobScheduleUtcOffsetMinutes"),
  };
}
