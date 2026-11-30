import { deepFreeze } from "../freeze";
import { LABOUR_SOURCES } from "../labour-rules/sources";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

/** An official value read on an opened page or instrument. */
function off(value: ParamValue, id: string): RuleParam {
  const source = LABOUR_SOURCES[id];
  if (source === undefined) throw new Error(`unknown source ${id}`);
  return { value, status: "official", source };
}

/** Our reading or choice, not law. */
function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/** No official number; the reason is in LABOUR_NOT_COMPUTED. */
const NONE: RuleParam = { value: null, status: "unsourced", source: null };

/** Why each unsourced key has no value (shown instead of a number). */
export const LABOUR_NOT_COMPUTED: Readonly<Record<string, string>> =
  deepFreeze({
    hirePermitAfterOfferDays: "no official day count was found for " +
      "issuing the work permit after the offer",
    hireMedicalTestDays: "no official day count was found for the " +
      "medical fitness test of a new hire",
    hireEmiratesIdDays: "no official day count was found for the " +
      "Emirates ID application of a new hire",
    hireWpsSetupDays: "no official day count was found for setting up " +
      "or registering in the Wage Protection System",
    cancelWithinDays: "no official text gives a number of days within " +
      "which the employer must cancel the permit; it only says to " +
      "cancel when the employment ends",
    emiLargeSecondHalfCheckDate: "no official page opened names 31 " +
      "December as the second-half check date",
    emiMidCheckDate: "no official page opened names a check date for " +
      "20 to 49 staff",
    emiMidContribution2026: "no 2026 amount is stated for the 20 to 49 " +
      "band",
    emiLargeBaseRate2026H1: "the official text gives a growth step, not " +
      "the base rate of the first half",
    emiHalfYearShortfallCharge: "the pages do not say how a first-half " +
      "shortfall is charged beyond the start date of 1 July 2026",
    retentionApplicantMonths: "UAE law sets no retention period for " +
      "applicant data; the client sets its own (PDPL Art 5(7))",
    iloeEmployerDuty: "no official text read places the ILOE " +
      "subscription duty on the employer; the insured worker subscribes",
    gccGratuityAmount: "no formula: the date a person entered the " +
      "extension system and the earlier-service rules are not given",
  });

const HIRE: Record<string, RuleParam> = {
  hirePermitApplyWithinDays: off(60, "LR_S22_C4"),
  hirePermitRenewFromDaysBeforeExpiry: off(60, "LR_S22_C4"),
  hireTransferApplyWithinDaysOfCancellation: off(90, "LR_S23_C7"),
  hireDayCountRule: conv("date-plus-days"),
  hirePermitAfterOfferDays: NONE,
  hireMedicalTestDays: NONE,
  hireEmiratesIdDays: NONE,
  hireWpsSetupDays: NONE,
};

const CANCEL: Record<string, RuleParam> = {
  cancelWithinDays: NONE,
  icpGraceDaysLongTermResidence: off(180, "LR_S19_ICP"),
  icpGraceDaysSkilledOrPropertyOwner: off(90, "LR_S19_ICP"),
  icpGraceDaysGuarantorOrHost: off(60, "LR_S19_ICP"),
  icpGraceDaysOther: off(30, "LR_S19_ICP"),
  icpOverstayFinePerDayFils: off(5000, "LR_S19_ICP"),
};

const WORKER: Record<string, RuleParam> = {
  noticeStartAfterLeaveRule: off("day-after-scheduled-return",
    "LR_DL33_ART35"),
  probationOncePerEmployer: off(true, "LR_DL33_ART9"),
  probationCountsTowardService: off(true, "LR_DL33_ART9"),
  partTimeLeaveMinWorkingDays: off(5, "LR_ER_ART18"),
  partTimeLeaveMaxHoursPerDay: off(8, "LR_ER_ART18"),
  partTimeGratuityTemporaryExcluded: off(true, "LR_ER_ART30"),
  recruitmentFeeChargeToWorkerAllowed: off(false, "LR_DL33_ART6_4"),
};

const RETENTION: Record<string, RuleParam> = {
  retentionApplicantMonths: NONE,
  retentionApplicantRule: off("only-while-purpose-lasts", "LR_PDPL_ART5_7"),
  retentionEmployeeFileMinYears: off(2, "LR_DL33_ART13"),
};

const ILOE: Record<string, RuleParam> = {
  iloeCategoryAMaxBasicFils: off(1600000, "LR_ILOE_SITE"),
  iloeCategoryAMonthlyFils: off(500, "LR_ILOE_SITE"),
  iloeCategoryBMonthlyFils: off(1000, "LR_ILOE_SITE"),
  iloeCategoryAYearlyFils: off(6000, "LR_ILOE_NEWS"),
  iloeCategoryBYearlyFils: off(12000, "LR_ILOE_NEWS"),
  iloeCategoryAMaxMonthlyBenefitFils: off(1000000, "LR_ILOE_SITE"),
  iloeCategoryBMaxMonthlyBenefitFils: off(2000000, "LR_ILOE_SITE"),
  iloeSubscribeWithinMonths: off(4, "LR_ILOE_NEWS"),
  iloeNewPermitsAfter: off("2023-10-01", "LR_ILOE_NEWS"),
  iloeNonSubscriptionFineFils: off(40000, "LR_ILOE_NEWS"),
  iloeEmployerDuty: NONE,
};

const WPS: Record<string, RuleParam> = {
  wpsRes340InForceFrom: off("2026-06-01", "LR_MR340_ART2"),
  wpsDueDayOfNextMonth: off(1, "LR_MR340_ART2"),
  wpsPaidThresholdPercent: off(85, "LR_MR340_ART2"),
  // Annex 1: the days after the due date on which a step is listed.
  wpsAnnexDays: off("1,2,5,11,16,21", "LR_MR340_ART2"),
};

const EMI: Record<string, RuleParam> = {
  emiLargeAnnualGrowthPercent: off(2, "LR_EM_S7"),
  emiLargeGrowthPercentPerHalfYear: off(1, "LR_EM_S8"),
  emiLargeFirstHalfCheckDate2026: off("2026-06-30", "LR_EM_S8"),
  emiLargeTargetBpsEnd2026: off(1000, "LR_EM_S11"),
  emiContributionFrom: off("2026-07-01", "LR_EM_S8"),
  emiContributionPerPostPerMonthFils: off(1000000, "LR_EM_S8"),
  emiContributionPerPostPerYearFils: off(12000000, "LR_EM_S8"),
  emiMidRequired2026: off(2, "LR_EM_S11"),
  emiMidContributionPerNational2024Fils: off(9600000, "LR_EM_S11"),
  emiMidContributionPerNational2025Fils: off(10800000, "LR_EM_S11"),
  emiMinWageFils: off(600000, "LR_EM_S10"),
  emiGccNotCounted: off(true, "LR_EM_S12"),
  emiLargeSecondHalfCheckDate: NONE,
  emiMidCheckDate: NONE,
  emiMidContribution2026: NONE,
  emiLargeBaseRate2026H1: NONE,
  emiHalfYearShortfallCharge: NONE,
};

const GCC: Record<string, RuleParam> = {
  gccGratuityAmount: NONE,
  gccHomeCountrySchemeViaGpssa: off(true, "LR_GPSSA_GCC"),
};

/** Labour rules read on 30 Nov 2026 (docs/research/2026-11-30-...). */
const AE_LABOUR_RULES: RulePack = {
  id: "ae-labour-rules",
  version: "2026-11-30",
  effectiveFrom: "2022-02-02",
  effectiveTo: null,
  params: { ...HIRE, ...CANCEL, ...WORKER, ...RETENTION, ...ILOE, ...WPS,
    ...EMI, ...GCC },
};

export const LABOUR_RULES_PACKS: readonly RulePack[] =
  deepFreeze([AE_LABOUR_RULES]);
