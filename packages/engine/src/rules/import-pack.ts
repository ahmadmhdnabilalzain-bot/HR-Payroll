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

const c = "convention";
const CONV = "ENGINE_CONVENTION";
const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

/**
 * Limits of the data-import checks. They are reading conventions of the
 * engine, not law. The tax number length has no source read yet, so it
 * has no value: the check refuses to run until a company supplies one.
 */
const IMPORT_CHECKS: Record<string, RuleParam> = {
  // A date outside these years is read as a typing error.
  importYearMin: param(1900, c, CONV),
  importYearMax: param(2100, c, CONV),
  // A five-digit number between these is read as a spreadsheet day count.
  importSerialMin: param(20001, c, CONV),
  importSerialMax: param(79999, c, CONV),
  // ISO 13616 gives one fixed length per country; only AE is held here.
  importIbanLengthAE: param(23, c, CONV),
  importTaxNumberDigits: UNSOURCED,
};

const IMPORT_2026: RulePack = {
  id: "import-checks",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: IMPORT_CHECKS,
};

export const IMPORT_PACKS: readonly RulePack[] = deepFreeze([IMPORT_2026]);
