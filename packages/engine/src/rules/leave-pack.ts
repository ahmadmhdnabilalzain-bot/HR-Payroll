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
const c = "convention";
const EC = "ENGINE_CONVENTION";

/**
 * Leave entitlements beyond the sick and maternity pay steps (those
 * stay in the payroll pack, DL Arts 30 and 31, and this pack never
 * repeats them). Every value is read from the official English text
 * of the Decree-Law (uaelegislation.gov.ae, 29 Nov 2026) and carries
 * the status of that reading; nothing here says a company complies.
 * Verify with a lawyer before relying on it.
 */
const LEAVE: Record<string, RuleParam> = {
  // 31(1): "within a period not exceeding three (3) business days and
  // submit a medical report ... issued by the Medical Authority".
  leaveSickNotifyBusinessDays: param(3, o, "DL33_ART31_1"),
  leaveSickProofRequired: param(true, o, "DL33_ART31_1"),
  // 30(1) names no proof for the 60 days; 30(5) (early start) and
  // 30(2) (illness extension) name a certificate. Asking for one on
  // every request is the product's convention, not the law's text.
  leaveMaternityProofRequired: param(true, c, EC),
  // 32(1)(a): "five (5) days ... spouse; and Three (3) days" for
  // mother, father, son, brother, sister, grandson, grandfather or
  // grandmother, "starting as of the date of death". Calendar days.
  leaveBereavementSpouseDays: param(5, o, "DL33_ART32"),
  leaveBereavementKinDays: param(3, o, "DL33_ART32"),
  // 32(1)(b): "(5) five working days ... within a period of six (6)
  // months as of the date of the child's birth".
  leaveParentalDays: param(5, o, "DL33_ART32"),
  leaveParentalWindowMonths: param(6, o, "DL33_ART32"),
  // 32(2): "ten (10) business days per year ... not less than two
  // years" of service. "May be granted": a grant, not a right.
  leaveStudyDays: param(10, o, "DL33_ART32"),
  leaveStudyMinServiceYears: param(2, o, "DL33_ART32"),
  // 32(4): "a proof of the same must be provided".
  leaveArt32ProofRequired: param(true, o, "DL33_ART32"),
  // 30(4): "thirty (30) days with full pay" after maternity leave for
  // a sick or disabled child, and "thirty (30) days without pay".
  leaveCompanionFullPayDays: param(30, o, "DL33_ART30_4"),
  leaveCompanionUnpaidDays: param(30, o, "DL33_ART30_4"),
  // 33(1): unpaid leave "upon the approval of the Employer".
  leaveUnpaidNeedsEmployer: param(true, o, "DL33_ART33"),
  // 34: no wage for absence after leave "without a legitimate
  // reason". Unauthorised absence otherwise is unpaid by convention.
  leaveUnauthorisedUnpaid: param(true, c, "ENGINE_CONVENTION"),
};

/** Hajj leave: not found in the Decree-Law text; company policy only. */
const NOT_FOUND: Record<string, RuleParam> = {
  leaveHajjDays: { value: null, status: "unsourced", source: null },
};

const AE_LEAVE_2022: RulePack = {
  id: "ae-leave",
  version: "2022-02-02",
  effectiveFrom: "2022-02-02",
  effectiveTo: null,
  params: { ...LEAVE, ...NOT_FOUND },
};

export const LEAVE_PACKS: readonly RulePack[] = deepFreeze([AE_LEAVE_2022]);
