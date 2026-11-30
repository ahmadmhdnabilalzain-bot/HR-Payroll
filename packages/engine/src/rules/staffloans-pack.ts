import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { RulePack, RuleParam } from "./types";

const CONV = "ENGINE_CONVENTION";
const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

/**
 * Staff loan limits. The most instalments is a tuning limit of this
 * engine, not a legal figure. The share of a month's wage that loan
 * instalments may take is not given as a number in the primary text
 * read (docs/research/2026-11-26-labour-law-primary.md, section 5:
 * Art 25(1)(a) says only "within the maximum monthly deduction rate"),
 * so it has no value and the engine refuses to run without one the
 * company supplies.
 */
const STAFF_LOANS_2026: RulePack = {
  id: "staff-loans",
  version: "2026-12-01",
  effectiveFrom: "2026-12-01",
  effectiveTo: null,
  params: {
    maxInstalments: { value: 60, status: "convention",
      source: sourceOf(CONV) },
    loanDeductionShareBps: UNSOURCED,
  },
};

export const STAFFLOAN_PACKS: readonly RulePack[] =
  deepFreeze([STAFF_LOANS_2026]);
