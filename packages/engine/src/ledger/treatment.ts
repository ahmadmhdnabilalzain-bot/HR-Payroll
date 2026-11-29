import { EngineError } from "../errors";

/**
 * The treatment of a ledger line (spec 3.7). The engine holds no rate;
 * a code names a treatment and the rate comes from a rule pack.
 * `undetermined` is not a treatment a line can post with: a person must
 * pick one (government and PRO fees start there, Q7; the rulebook says
 * never infer it). The contract has the same list; an api test pins
 * the two equal.
 */
export const TAX_TREATMENTS = ["standard", "zero", "exempt", "out-of-scope",
  "reverse-charge", "import", "undetermined"] as const;
export type TaxTreatment = (typeof TAX_TREATMENTS)[number];
export type DecidedTreatment = Exclude<TaxTreatment, "undetermined">;

export function isDecided(t: TaxTreatment): t is DecidedTreatment {
  return t !== "undetermined";
}

/**
 * The treatment a line posts with. A decided code is its own treatment
 * and takes no choice. An `undetermined` code needs a chosen, decided
 * treatment: there is no default.
 */
export function decideTreatment(code: TaxTreatment,
  chosen: TaxTreatment | null): DecidedTreatment {
  if (isDecided(code)) {
    if (chosen !== null && chosen !== code) {
      throw new EngineError("TREATMENT_CONFLICT",
        "A decided tax code cannot be overridden by a choice");
    }
    return code;
  }
  if (chosen === null) {
    throw new EngineError("TREATMENT_NOT_DECIDED",
      "A person must choose the treatment of an undetermined code");
  }
  if (!isDecided(chosen)) {
    throw new EngineError("TREATMENT_NOT_DECIDED",
      "The chosen treatment must itself be decided");
  }
  return chosen;
}
