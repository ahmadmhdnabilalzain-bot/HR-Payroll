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

const LAW = "LAW_33_2021";
const CONVENTION = "ENGINE_CONVENTION";

/** UAE end-of-service gratuity, Federal Decree-Law 33 of 2021. */
const AE_GRATUITY_2022: RulePack = {
  id: "ae-gratuity",
  version: "2022-02-02",
  effectiveFrom: "2022-02-02",
  effectiveTo: null,
  params: {
    minServiceYears: param(1, "official", LAW),
    tier1DaysPerYear: param(21, "official", LAW),
    tier1Years: param(5, "official", LAW),
    tier2DaysPerYear: param(30, "official", LAW),
    capYearsOfWage: param(2, "official", LAW),
    // The law says "two years' wage"; whether that is basic or total wage
    // is not settled in the fetched text.
    capBase: param("basic", "secondary", "X0PA_EOSB_CALC"),
    // Art 51(4), read in docs/research/2026-11-26-labour-law-primary.md.
    unpaidDaysExcluded: param(true, "official", "DL33_ART51_4"),
    // Article 51: the last basic wage.
    basicWageOnly: param(true, "official", LAW),
    // UAE nationals: pension legislation, not the Labour Law gratuity.
    // The u.ae end-of-service page states the rule (a government summary,
    // not the legal text; see the note on UAE_GOV_EOSB).
    nationalsExcluded: param(true, "official", "UAE_GOV_EOSB"),
    // ER 19(2): the cash equivalent of leave is paid on the basic salary.
    leavePayBase: param("basic", "official", "ER1_2022_ART19_2"),
    // The law counts "21 days' wage" and names no divisor: dividing by 30
    // is our working rule (a press summary uses it too), not the law.
    dailyWageDivisor: param(30, "convention", CONVENTION),
    // Leave pay daily rate: the leaves page gives the basic-salary base
    // but no divisor, so 30 is our choice, not the gratuity source's.
    leavePayDivisor: param(30, "convention", CONVENTION),
    // Art 51(3): a part of a year is paid in proportion.
    partYearProRata: param(true, "official", "DL33_ART51_3"),
    monthsPerYear: param(12, "convention", CONVENTION),
    // Denominator for the leftover days of a part year.
    yearDayCount: param(365, "convention", CONVENTION),
    endDateInclusive: param(true, "convention", CONVENTION),
    // 29 February joiners: anniversary on 28 February in non-leap years.
    leapDayAnniversary: param("clamp-to-last-day-of-month", "convention",
      CONVENTION),
    roundingMode: param("HALF_UP", "convention", CONVENTION),
    // No fetched source covers GCC nationals; no default.
    gccNationalGratuity: { value: null, status: "unsourced", source: null },
  },
};

/** Frozen, with every param and source: preview works on copies. */
export const GRATUITY_PACKS: readonly RulePack[] =
  deepFreeze([AE_GRATUITY_2022]);
