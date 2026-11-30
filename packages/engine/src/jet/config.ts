import { EngineError } from "../errors";
import { JET_PACKS } from "../rules/jet-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";
import type { JetConfig } from "./types";

/** Names for sets of rest days (vocabulary only; no default is chosen). */
export const WEEKEND_PATTERNS: Readonly<Record<string, readonly number[]>> =
  Object.freeze({
    "sat-sun": [6, 0],
    "fri-sat": [5, 6],
    "fri-sun": [5, 6, 0],
    sun: [0],
  });

/** What only the company knows. */
export interface JetCompany {
  yearEnd: string;
  holidays: Readonly<Record<string, string>>;
}

/**
 * The tests' settings from the rule pack. `ov` must name the company's
 * `weekendPattern`; there is no default, so without it this throws
 * UNSOURCED_PARAM. Any other pack figure may be overridden in `ov`.
 */
export function jetConfigFrom(onDate: string,
  ov: Record<string, ParamValue>, company: JetCompany): JetConfig {
  const pack = selectPack(JET_PACKS, onDate);
  const num = (k: string) => Number(requireParam(pack, k, ov).value);
  const pattern = String(requireParam(pack, "weekendPattern", ov).value);
  const days = Object.hasOwn(WEEKEND_PATTERNS, pattern)
    ? WEEKEND_PATTERNS[pattern] : undefined;
  if (days === undefined) {
    throw new EngineError("JET_WEEKEND_PATTERN_UNKNOWN",
      "The weekend pattern is not one of the known names",
      { pattern, known: Object.keys(WEEKEND_PATTERNS).join(",") });
  }
  const generic = String(requireParam(pack, "genericNarrations", ov).value);
  return { largeManualThreshold: BigInt(num("largeManualThresholdFils")),
    graceDays: num("postedGraceDays"), yearEnd: company.yearEnd,
    weekendDays: days, holidays: company.holidays,
    roundMultiple: BigInt(num("roundMultipleFils")),
    roundMinimum: BigInt(num("roundMinimumFils")),
    rareMax: num("rareMaxEntries"), backdateDays: num("backdateDays"),
    minNarrationLength: num("minNarrationLength"),
    genericNarrations: generic.split(","),
    utcOffsetHours: num("localUtcOffsetHours") };
}
