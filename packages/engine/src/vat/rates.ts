import { selectPack } from "../rules/select";
import type { RulePack, RuleStatus } from "../rules/types";
import { VAT_PACKS } from "../rules/vat-pack";
import { intParam, modeParam } from "../tax/params";
import type { RoundingMode } from "../money";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Unverified, type UnverifiedCode } from "./unverified";

/**
 * The rate and the rounding a calculation uses, read from the rule
 * pack on a date. The engine holds no rate: `standardBps` is in basis
 * points (hundredths of a percent).
 */
export interface VatRates {
  readonly standardBps: bigint;
  readonly rounding: RoundingMode;
  readonly unverified: readonly Unverified[];
}

/** Build rates from given values; the statuses decide the flags. */
export function makeRates(
  standardBps: bigint,
  rounding: RoundingMode,
  rateStatus: RuleStatus,
  roundingStatus: RuleStatus,
): VatRates {
  const codes: UnverifiedCode[] = ["ROUNDING_LEVEL_NOT_STATED"];
  if (rateStatus !== "official") codes.push("RATE_SOURCE_SECONDARY");
  if (roundingStatus !== "official") codes.push("ROUNDING_TIE_CONVENTION");
  return { standardBps, rounding, unverified: flagsOf(codes) };
}

/** The standard rate and rounding effective on a date (ae-vat pack). */
export function vatRatesOn(
  onDate: string,
  packs: readonly RulePack[] = VAT_PACKS,
): VatRates {
  const pack = selectPack(packs, onDate);
  const rate = intParam(pack, "standardRateBps", undefined, 0);
  const mode = modeParam(pack, "vatRounding");
  return makeRates(rate.v, mode.v, rate.rule.status, mode.rule.status);
}

export { VAT_LEDGER_PACKS };
