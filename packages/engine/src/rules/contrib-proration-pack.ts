import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack, RuleStatus } from "./types";

function param(value: ParamValue, status: Exclude<RuleStatus, "unsourced">,
  sourceId: string): RuleParam {
  return { value, status, source: sourceOf(sourceId) };
}

const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

/**
 * How a pension or social-security contribution is cut for a month that
 * is only partly worked (competitor gap 31). One value per scheme and
 * case, each with its source and status; the rates and the salary come
 * from the GPSSA pack. A method is one of:
 *
 * - "full-month": a part of a month counts as a full month (no cut);
 * - "none-if-partial": nothing is due for the partial month;
 * - "pro-rata-days": the month's contribution times days worked over
 *   the days of the month.
 *
 * A case no text read settles is unsourced, and the line it feeds is
 * "Not computed" with the reason. Nothing here says an authority
 * accepts a figure.
 */
const AE_CONTRIB_PRORATION_2023: RulePack = {
  id: "ae-contrib-proration",
  version: "2023-10-31",
  effectiveFrom: "2023-10-31",
  effectiveTo: null,
  params: {
    // DL57 11(3): "part of a month is considered a full month".
    contribDl57JoiningMethod: param("full-month", "official",
      "DL57_ART11"),
    contribDl57LeavingMethod: param("full-month", "official",
      "DL57_ART11"),
    // L7 Art 10: not payable "for the part of the month on which the
    // service ends".
    contribL7LeavingMethod: param("none-if-partial", "official",
      "L7_ART10"),
    // No text read says how Law 7 treats the joining month.
    contribL7JoiningMethod: UNSOURCED,
    // No text read gives the rule for GCC nationals working in the UAE.
    contribGccMethod: UNSOURCED,
    contribGccEmployeeBps: UNSOURCED,
    contribGccEmployerBps: UNSOURCED,
    // How days are counted for "pro-rata-days": calendar days.
    contribDaysBasis: param("calendar-days", "convention",
      "ENGINE_CONVENTION"),
  },
};

export const CONTRIB_PRORATION_PACKS: readonly RulePack[] =
  deepFreeze([AE_CONTRIB_PRORATION_2023]);
