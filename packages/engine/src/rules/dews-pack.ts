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
 * DIFC employee workplace savings (DEWS) plan: the employer's monthly
 * contribution and the earlier gratuity. Each value below was checked
 * on 1 Dec 2026 against the DIFC Employment Law (Consolidated Version
 * 5, July 2025) text, "as we read it". Records: docs/research/
 * dews-sources-2026-12-01.md. A value with status "unsourced" is never
 * used: the engine returns Not computed instead of a number.
 */
export const DEWS_PARAMS: Record<string, RuleParam> = {
  // 66(7)(a): "five point eight three percent (5.83%) of an Employee's
  // Monthly Basic Wage for the first five (5) years of ... service".
  dewsFirstTierBps: param(583, o, "DIFC_EL_66_7"),
  // 66(7)(b): "eight point three three percent (8.33%) ... for each
  // additional year of service".
  dewsLaterTierBps: param(833, o, "DIFC_EL_66_7"),
  // 66(7)(a): "the first five (5) years of an Employee's service",
  // inclusive of service before the commencement date.
  dewsFirstTierYears: param(5, o, "DIFC_EL_66_7"),
  // 66(8)(b): "not be less than fifty percent (50%) of the Employee's
  // Monthly Wage".
  dewsBasicFloorBps: param(5000, o, "DIFC_EL_66_8"),
  // 66(8)(c): "dividing the Employee's Basic Wage by three hundred and
  // sixty five (365)".
  dewsDailyDivisor: param(365, o, "DIFC_EL_66_8"),
  // 66(17): "by the twenty first (21st) day of the next calendar month".
  dewsDueDay: param(21, o, "DIFC_EL_66_17"),
  // Definitions, "Qualifying Scheme Commencement Date" (a): "1 February
  // 2020 for an Employee ... already employed ... on that date".
  dewsCommencement: param("2020-02-01", o, "DIFC_EL_66_1_3"),
  // 66(2)(a): "twenty one (21) days of the Employee's Basic Wage for
  // each year of the first five (5) years of service".
  gratuityFirstDays: param(21, o, "DIFC_EL_66_1_3"),
  // 66(2)(b): "thirty (30) days ... for each additional year".
  gratuityLaterDays: param(30, o, "DIFC_EL_66_1_3"),
  gratuityFirstYears: param(5, o, "DIFC_EL_66_1_3"),
  // 66(2): "shall not exceed an amount equal to two (2) times the
  // Annual Wage of the Employee".
  gratuityCapAnnualWages: param(2, o, "DIFC_EL_66_1_3"),
  // 66(1): "completes continuous employment of at least one (1) year".
  gratuityMinYears: param(1, o, "DIFC_EL_66_1_3"),
  // 66(3)(a): the gratuity Basic Wage "shall not be less than fifty
  // percent (50%) of the Employee's Annual Wage" (the gratuity floor).
  gratuityBasicFloorBps: param(5000, o, "DIFC_EL_66_1_3"),
  // 65(3): a UAE or GCC national's top-up applies where the monthly
  // top-up is "equal to or greater than AED 1,000". The top-up start
  // date (Commencement Date (c): the month after the amending law's
  // enactment) was not found on an official page, so it stays unused.
  dewsNationalTopUp: UNSOURCED,
  // No contribution cap was found in the Employment Law text read.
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
