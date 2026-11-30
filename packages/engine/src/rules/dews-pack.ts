import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack, RuleStatus } from "./types";

function param(
  value: ParamValue,
  status: Exclude<RuleStatus, "unsourced">,
  sourceId: string,
): RuleParam {
  return { value, status, source: sourceOf(sourceId) };
}

const o = "official";
const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

/**
 * DIFC Employee Workplace Savings (DEWS) plan: the employer's
 * monthly contribution and the earlier gratuity. Every value is read
 * from the DIFC Employment Law text (30 Nov 2026), "as we read it".
 */
export const DEWS_PARAMS: Record<string, RuleParam> = {
  // 66(7)(a): "5.83% of an Employee's Monthly Basic Wage for the first
  // five (5) years of an Employee's service".
  dewsFirstTierBps: param(583, o, "DIFC_EL_66_7"),
  // 66(7)(b): "8.33% ... for each additional year of service".
  dewsLaterTierBps: param(833, o, "DIFC_EL_66_7"),
  // 66(7)(a): the first tier is five years, counting earlier service.
  dewsFirstTierYears: param(5, o, "DIFC_EL_66_7"),
  // 66(8)(b): basic "not less than fifty percent (50%)" of the wage.
  dewsBasicFloorBps: param(5000, o, "DIFC_EL_66_8"),
  // 66(8)(c): "dividing the Employee's Basic Wage by 365".
  dewsDailyDivisor: param(365, o, "DIFC_EL_66_8"),
  // 66(17): paid "by the twenty first (21st) day of the next month".
  dewsDueDay: param(21, o, "DIFC_EL_66_17"),
  // Schedule 1: commencement 1 February 2020 for earlier employees.
  dewsCommencement: param("2020-02-01", o, "DIFC_EL_66_1_3"),
  // 66(2)(a): "21 days of Basic Wage for each year of the first 5".
  gratuityFirstDays: param(21, o, "DIFC_EL_66_1_3"),
  // 66(2)(b): "30 days ... for each additional year".
  gratuityLaterDays: param(30, o, "DIFC_EL_66_1_3"),
  gratuityFirstYears: param(5, o, "DIFC_EL_66_1_3"),
  // 66(2): total "shall not exceed two (2) times the Annual Wage".
  gratuityCapAnnualWages: param(2, o, "DIFC_EL_66_1_3"),
  // 66(1): "continuous employment of at least one (1) year".
  gratuityMinYears: param(1, o, "DIFC_EL_66_1_3"),
  // 65 and 66(7)(c): nationals sit in GPSSA; the top-up start date and
  // any contribution cap were not found on an official page.
  dewsNationalTopUp: UNSOURCED,
  dewsContributionCap: UNSOURCED,
  dewsRoundingMode: param("HALF_UP", "convention", "ENGINE_CONVENTION"),
};

export const DEWS_PACKS: readonly RulePack[] = deepFreeze([{
  id: "difc-dews",
  version: "2020-02-01",
  effectiveFrom: "2020-02-01",
  effectiveTo: null,
  params: DEWS_PARAMS,
}]);
