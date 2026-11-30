import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { RulePack, RuleParam } from "./types";

const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

function conv(value: number | string): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Thresholds for the journal-entry tests. They are tuning choices of
 * this engine, not law and not a standard's own figures: a company may
 * override each one. Amounts are fils. The weekend pattern is the
 * company's own and has no default, so the engine refuses to run until
 * one is supplied. Holiday dates are never held here: the caller passes
 * the days its calendar treats as rest days.
 */
const JET_2026: RulePack = {
  id: "journal-tests",
  version: "2026-12-01",
  effectiveFrom: "2026-12-01",
  effectiveTo: null,
  params: {
    // Manual journals at or above this are listed (AED 100,000).
    largeManualThresholdFils: conv(10_000_000),
    // Days after the end of its own month a posting counts as late.
    postedGraceDays: conv(5),
    // A round amount is a whole multiple of this (AED 1,000) ...
    roundMultipleFils: conv(100_000),
    // ... and at least this much (AED 10,000).
    roundMinimumFils: conv(1_000_000),
    // A user with at most this many manual journals is rare.
    rareMaxEntries: conv(2),
    // Entry date this many days before the day it was entered.
    backdateDays: conv(7),
    minNarrationLength: conv(6),
    genericNarrations: conv("-,.,na,n/a,nil,jv,journal,adjustment,adj," +
      "entry,test"),
    // Hours added to the stored UTC instant to get the company's day.
    localUtcOffsetHours: conv(4),
    weekendPattern: UNSOURCED,
  },
};

export const JET_PACKS: readonly RulePack[] = deepFreeze([JET_2026]);
