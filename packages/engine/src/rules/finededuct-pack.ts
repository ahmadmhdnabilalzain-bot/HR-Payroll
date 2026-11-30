import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { RulePack, RuleParam } from "./types";

const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

/**
 * Fines recharged to a worker. All deductions of a month together stay
 * within half the wage: Decree-Law 33 of 2021, Art 25(2), read in
 * docs/research/2026-11-26-labour-law-primary.md section 5.
 *
 * The monthly fine limit is not set here. The primary text gives two
 * readings that conflict: 5% of the wage (Art 25(1)(f)) and five days'
 * wage (Art 39(1)(c)). The research file says a legal ruling is needed,
 * so neither is a value of this pack: both are unsourced and the engine
 * refuses to run until the company supplies its own limit.
 */
const FINE_DEDUCTIONS_2026: RulePack = {
  id: "fine-deductions",
  version: "2026-12-01",
  effectiveFrom: "2026-12-01",
  effectiveTo: null,
  params: {
    overallDeductionCapBps: { value: 5000, status: "official",
      source: sourceOf("DL33_ART25") },
    monthlyFineCapBps: UNSOURCED,
    monthlyFineCapDays: UNSOURCED,
    wageDaysPerMonth: { value: 30, status: "convention",
      source: sourceOf("ENGINE_CONVENTION") },
  },
};

export const FINEDEDUCT_PACKS: readonly RulePack[] =
  deepFreeze([FINE_DEDUCTIONS_2026]);
