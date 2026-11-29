import { EngineError } from "../errors";
import {
  LEDGER_ZERO,
  ledgerAbs,
  ledgerMulDiv,
  ledgerSub,
  ledgerSum,
  type LedgerFils,
} from "../ledger/money";
import type { RoundingMode } from "../money";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";
import { VAT_PACKS } from "../rules/vat-pack";
import { dateParam, intParam, modeParam } from "../tax/params";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/**
 * Apportionment of input tax that relates partly to taxable supplies
 * (ER 55(6)-(11)). Two methods are held as pluggable strategies:
 *
 * - `input-tax-ratio`: in force until the first tax year that commences
 *   after the pack's date (ER 55(7) as the English PDF words it);
 * - `value-of-supplies`: the later text (ER 55(7) as amended), from the
 *   first tax year commencing after that date.
 *
 * BOOKS MODE ONLY (spec 3.7): in sub-ledger mode no ratio, share or
 * adjustment is computed; these functions are not called there.
 *
 * A strategy only PROPOSES a share. A named person decides the figure
 * that reaches a return; nothing here says the method is correct.
 */
export interface ApportionConfig {
  /** The tax year of the later text starts strictly after this day. */
  valueOfSuppliesAfter: string;
  percentRounding: RoundingMode;
  amountRounding: RoundingMode;
  actualUseThresholdFils: bigint;
}

export function apportionConfigOn(
  onDate: string,
  packs: readonly RulePack[] = VAT_LEDGER_PACKS,
  vatPacks: readonly RulePack[] = VAT_PACKS,
): ApportionConfig {
  const pack = selectPack(packs, onDate);
  return {
    valueOfSuppliesAfter: dateParam(pack, "valueOfSuppliesAfter").v,
    percentRounding: modeParam(pack, "percentRounding").v,
    amountRounding: modeParam(selectPack(vatPacks, onDate),
      "vatRounding").v,
    actualUseThresholdFils: intParam(pack, "actualUseThresholdFils",
      undefined, 0).v,
  };
}

export type ApportionFigures =
  | {
    method: "input-tax-ratio";
    /** Input tax wholly attributable to supplies that carry deduction
     * (taxable and zero-rated). */
    deductionBearingInputVat: LedgerFils;
    /** That plus the input tax wholly attributable to the rest. */
    totalInputVat: LedgerFils;
  }
  | {
    method: "value-of-supplies";
    /** Value of the supplies in DL 54(1). */
    taxableSupplies: LedgerFils;
    allSupplies: LedgerFils;
    /** Capital-asset supplies and reverse-charge receipts, which do
     * not enter the percentage (ER 55(7)(b)); taken out of each side. */
    excludedFromTaxable: LedgerFils;
    excludedFromAll: LedgerFils;
  };

export interface ApportionmentProposal extends Proposed {
  method: string;
  /** The ratio before any rounding. */
  numerator: LedgerFils;
  denominator: LedgerFils;
  /** Whole percent where the method rounds to one; else null. */
  wholePercent: bigint | null;
  residualInputVat: LedgerFils;
  /** Share of the residual proposed for deduction. */
  proposedShare: LedgerFils;
  /** What stays in cost: the residual less the proposed share. */
  remainder: LedgerFils;
}

export interface ApportionmentStrategy {
  readonly method: string;
  /** Does this method govern a tax year starting on this day? */
  applies(taxYearStart: string, cfg: ApportionConfig): boolean;
  propose(residual: LedgerFils, figures: ApportionFigures,
    cfg: ApportionConfig): ApportionmentProposal;
}

function wrongFigures(method: string): never {
  throw new EngineError("APPORTION_FIGURES_MISMATCH",
    "The figures belong to another method", { method });
}

function ratioError(): never {
  throw new EngineError("APPORTION_RATIO_INVALID",
    "A ratio needs 0 <= numerator <= denominator");
}

function finish(method: string, num: LedgerFils, den: LedgerFils,
  whole: bigint | null, residual: LedgerFils, cfg: ApportionConfig,
  codes: UnverifiedCode[]): ApportionmentProposal {
  let share = LEDGER_ZERO;
  if (den > 0n) {
    share = whole === null
      ? ledgerMulDiv(residual, num, den, cfg.amountRounding)
      : ledgerMulDiv(residual, whole, 100n, cfg.amountRounding);
  }
  return { status: "proposed", method, numerator: num, denominator: den,
    wholePercent: whole, residualInputVat: residual,
    proposedShare: share, remainder: ledgerSub(residual, share),
    unverified: flagsOf(codes) };
}

const RATIO = "input-tax-ratio";
const VALUE = "value-of-supplies";

export const INPUT_TAX_RATIO: ApportionmentStrategy = {
  method: RATIO,
  applies: (start, cfg) => start <= cfg.valueOfSuppliesAfter,
  propose(residual, f, cfg) {
    if (f.method !== RATIO) wrongFigures(RATIO);
    const num = f.deductionBearingInputVat;
    const den = f.totalInputVat;
    if (num < 0n || num > den) ratioError();
    return finish(RATIO, num, den, null, residual, cfg,
      ["APPORTION_INPUT_RATIO_FORMULA_SECONDARY",
        "APPORTION_ROUNDING_NOT_STATED", "APPORTION_DENOMINATOR_UNRESOLVED"]);
  },
};

export const VALUE_OF_SUPPLIES: ApportionmentStrategy = {
  method: VALUE,
  applies: (start, cfg) => start > cfg.valueOfSuppliesAfter,
  propose(residual, f, cfg) {
    if (f.method !== VALUE) wrongFigures(VALUE);
    const num = ledgerSub(f.taxableSupplies, f.excludedFromTaxable);
    const den = ledgerSub(f.allSupplies, f.excludedFromAll);
    if (num < 0n || num > den) ratioError();
    const whole = den === LEDGER_ZERO ? 0n
      : ledgerMulDiv(num, 100n, den, cfg.percentRounding);
    return finish(VALUE, num, den, whole, residual, cfg,
      ["APPORTION_FUTURE_TEXT_COMMENCEMENT",
        "APPORTION_DENOMINATOR_UNRESOLVED", "ROUNDING_TIE_CONVENTION"]);
  },
};

export const DEFAULT_STRATEGIES: readonly ApportionmentStrategy[] =
  Object.freeze([INPUT_TAX_RATIO, VALUE_OF_SUPPLIES]);

/** The one strategy whose date range covers the tax year start. */
export function selectApportionment(
  taxYearStart: string,
  cfg: ApportionConfig,
  strategies: readonly ApportionmentStrategy[] = DEFAULT_STRATEGIES,
): ApportionmentStrategy {
  const hits = strategies.filter((s) => s.applies(taxYearStart, cfg));
  const [first, second] = hits;
  if (first === undefined || second !== undefined) {
    throw new EngineError("APPORTION_METHOD_UNRESOLVED",
      "Exactly one method must govern the tax year",
      { taxYearStart, found: hits.map((s) => s.method).join(",") });
  }
  return first;
}

export interface AnnualAdjustment extends Proposed {
  /** Positive: more is proposed for deduction; negative: less. */
  adjustment: LedgerFils;
}

/**
 * ER 55(9)-(10): the annual calculation, made in the first period of
 * the next tax year, against the shares already taken in the year.
 */
export function annualAdjustment(
  periodShares: readonly LedgerFils[],
  annualShare: LedgerFils,
): AnnualAdjustment {
  return { status: "proposed",
    adjustment: ledgerSub(annualShare, ledgerSum(periodShares)),
    unverified: flagsOf(["APPORTION_ANNUAL_TEXT_COMMENCEMENT"]) };
}

export interface ActualUseResult extends Proposed {
  difference: LedgerFils;
  exceedsThreshold: boolean;
  /** The difference when above the threshold, else zero (ER 55(11)). */
  adjustment: LedgerFils;
}

/** ER 55(11): adjust by the difference when it exceeds the threshold. */
export function actualUseTest(
  apportionedShare: LedgerFils,
  actualUseShare: LedgerFils,
  cfg: ApportionConfig,
): ActualUseResult {
  const difference = ledgerSub(actualUseShare, apportionedShare);
  const exceeds = ledgerAbs(difference) > cfg.actualUseThresholdFils;
  return { status: "proposed", difference, exceedsThreshold: exceeds,
    adjustment: exceeds ? difference : LEDGER_ZERO,
    unverified: flagsOf(["APPORTION_ANNUAL_TEXT_COMMENCEMENT"]) };
}
