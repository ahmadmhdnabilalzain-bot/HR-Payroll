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
 * The fixed choices of the pay-formula engine (area payformula). They
 * are engine conventions, not law: how long a formula may be, how a
 * result is rounded, how a part month counts days. The calendar rules
 * a company might want (which weekday is the rest day, whether a month
 * counts working days instead of calendar days) are listed as
 * unsourced: the engine reads paid days from the attendance it is
 * given and never assumes a rest day, so it does not read them, and it
 * will refuse to run if a future version starts to without a value.
 * Nothing here says an authority accepts a figure.
 */
const PAYFORMULA_2026: RulePack = {
  id: "payformula",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: {
    formulaMaxLength: param(300, "convention", "ENGINE_CONVENTION"),
    roundingMode: param("HALF_UP", "convention", "ENGINE_CONVENTION"),
    // A month without attendance must not stop the payroll.
    divideByZero: param("zero", "convention", "ENGINE_CONVENTION"),
    // Part months are cut by calendar days, as the payroll always did.
    prorationDayBasis: param("calendar-days", "convention",
      "ENGINE_CONVENTION"),
    // Retro pay re-prices rates; quantities stay as they were paid.
    retroQuantityBasis: param("as-paid", "convention",
      "ENGINE_CONVENTION"),
    // Not read by the engine: no source says which day is the rest day
    // for a company, and the paid days come from attendance.
    restDayWeekday: UNSOURCED,
    workingDaysBasis: UNSOURCED,
  },
};

export const PAYFORMULA_PACKS: readonly RulePack[] =
  deepFreeze([PAYFORMULA_2026]);
