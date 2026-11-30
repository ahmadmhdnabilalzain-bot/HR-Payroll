import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/** Phone clock-in checks: engineering conventions, not legal rules. */
const PHONE: Record<string, RuleParam> = {
  // A fix less accurate than this (metres) says too little.
  phoneMaxAccuracyMeters: conv(100),
  // Faster than this between two punches is not travel by road.
  phoneMaxSpeedKmh: conv(160),
  // Moves of this many km or less are never called impossible.
  phoneMinTravelKm: conv(1),
};

export const PHONE_CLOCK_PACKS: readonly RulePack[] = deepFreeze([{
  id: "phone-clock",
  version: "2026-11-30",
  effectiveFrom: "2026-11-30",
  effectiveTo: null,
  params: PHONE,
}]);
