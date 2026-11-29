import { EngineError } from "../errors";
import {
  decideTreatment,
  type DecidedTreatment,
  type TaxTreatment,
} from "../ledger/treatment";
import type { VatRates } from "./rates";
import { flagsOf, type Unverified, type UnverifiedCode } from "./unverified";

export type VatDirection = "sale" | "purchase";

export interface TaxCodeFacts {
  /** The treatment on the tax code; may be `undetermined`. */
  code: TaxTreatment;
  /** A person's choice for an `undetermined` code. */
  chosen: TaxTreatment | null;
  direction: VatDirection;
  /** The counterparty sits in a designated zone: an input flag. */
  designatedZone: boolean;
}

/** How a decided line is taxed. A null rate means "entered, not set". */
export interface DecidedResolution {
  status: "decided";
  treatment: DecidedTreatment;
  /** Basis points for standard and reverse charge; 0 for the zero-rate
   * kinds; null for an import, whose tax is entered from customs. */
  rateBps: bigint | null;
  /** True when the taxable person accounts for the tax to itself. */
  selfAssessed: boolean;
  unverified: readonly Unverified[];
}

/**
 * No treatment yet. Nothing posts. `fallback` is the conservative
 * proposal a person may accept: a sale is charged at the standard
 * rate, a purchase gets no input deduction. Zero, exempt and
 * out-of-scope are never inferred.
 */
export interface UndecidedResolution {
  status: "undecided";
  fallback: "standard" | "no-input-deduction";
  unverified: readonly Unverified[];
}

export type Resolution = DecidedResolution | UndecidedResolution;

const SALE_ONLY_BARRED: readonly DecidedTreatment[] =
  ["reverse-charge", "import"];

function checkDirection(t: DecidedTreatment, d: VatDirection): void {
  if (d === "sale" && SALE_ONLY_BARRED.includes(t)) {
    throw new EngineError("TREATMENT_DIRECTION_INVALID",
      "Reverse charge and import apply to purchases only",
      { treatment: t, direction: d });
  }
}

function rateOf(t: DecidedTreatment, rates: VatRates): bigint | null {
  if (t === "standard" || t === "reverse-charge") return rates.standardBps;
  return t === "import" ? null : 0n;
}

/**
 * Resolves a tax code to the treatment and rate a line is taxed with
 * (DL 45, 46, 48; ER 48). A decided code is its own treatment and a
 * conflicting choice throws. The designated-zone flag changes nothing
 * and adds an open item: the zone list and ER 51 are not read.
 */
export function resolveTaxCode(facts: TaxCodeFacts, rates: VatRates):
  Resolution {
  const codes: UnverifiedCode[] = [];
  if (facts.designatedZone) codes.push("DESIGNATED_ZONE_LIST_NOT_READ");
  let treatment: DecidedTreatment;
  try {
    treatment = decideTreatment(facts.code, facts.chosen);
  } catch (e) {
    if (e instanceof EngineError && e.code === "TREATMENT_NOT_DECIDED") {
      return { status: "undecided", unverified: flagsOf(codes),
        fallback: facts.direction === "sale" ? "standard"
          : "no-input-deduction" };
    }
    throw e;
  }
  checkDirection(treatment, facts.direction);
  const reverse = treatment === "reverse-charge";
  if (reverse) codes.push("REVERSE_CHARGE_SCOPE_PARTIAL");
  if (treatment === "standard" || reverse) {
    codes.push(...rates.unverified.map((u) => u.code));
  }
  return { status: "decided", treatment, rateBps: rateOf(treatment, rates),
    selfAssessed: reverse, unverified: flagsOf(codes) };
}
