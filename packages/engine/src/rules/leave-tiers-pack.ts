import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Pay steps for a year's leave days, as data. The statutory sick-leave
 * steps stay in the payroll pack; this table is an optional alternative
 * and carries only the status of a convention. A company that wants a
 * different scale overrides these values. Day 0 means "no such tier".
 */
const TIERS: Record<string, RuleParam> = {
  tier1ToDay: conv(15),
  tier1PayPercent: conv(100),
  tier2ToDay: conv(45),
  tier2PayPercent: conv(50),
  tier3ToDay: conv(90),
  tier3PayPercent: conv(0),
};

export const LEAVE_TIER_PACKS: readonly RulePack[] = deepFreeze([{
  id: "leave-tiers",
  version: "2026-11-30",
  effectiveFrom: "2026-11-30",
  effectiveTo: null,
  params: TIERS,
}]);
