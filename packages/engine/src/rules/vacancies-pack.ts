import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/** Seats are counted in hundredths of a full-time seat. */
const VAC: Record<string, RuleParam> = {
  fullTimeHundredths: conv(100),
};

export const VACANCY_PACKS: readonly RulePack[] = deepFreeze([{
  id: "vacancies",
  version: "2026-11-30",
  effectiveFrom: "2026-11-30",
  effectiveTo: null,
  params: VAC,
}]);
