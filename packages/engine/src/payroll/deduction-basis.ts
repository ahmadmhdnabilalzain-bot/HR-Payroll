import { EngineError } from "../errors";
import { fils, mulDiv, type Fils, type RoundingMode } from "../money";
import type { TraceLine } from "../trace-types";

/**
 * Deduction basis (PAY-032): what a deduction is taken from. A company
 * policy sets, per deduction type, whether a percentage is read off the
 * basic salary, the gross pay or the net pay before this deduction.
 * Pure, fils only, no clock. The Article 25 caps are NOT applied here:
 * the amount this returns is what the payslip is asked to take, and
 * `applyDeductions` caps it like every other request.
 *
 * The basis the company chose is recorded on the deduction line, so the
 * payslip can say "Taken from: basic" (`takenFromText`).
 */
export type DeductionBasis = "basic" | "gross" | "net";

export const DEDUCTION_BASES: readonly DeductionBasis[] =
  ["basic", "gross", "net"];

/** A fixed sum, or a percentage (basis points) of the chosen basis. */
export type BasisRule =
  | { type: "fixed"; amount: Fils }
  | { type: "percent"; bps: bigint };

/** The payslip's three figures; `net` is before this deduction. */
export interface BasisFigures { basic: Fils; gross: Fils; net: Fils }

export interface BasisInput {
  /** The deduction type, e.g. "violation" or "loan". */
  kind: string;
  ref: string;
  rule: BasisRule;
  basis: DeductionBasis;
  figures: BasisFigures;
  /** Rounding of a percentage; the default never takes more. */
  rounding?: RoundingMode;
}

export interface BasisResult {
  /** What the payslip is asked to take (before the Article 25 caps). */
  amount: Fils;
  basis: DeductionBasis;
  /** The figure the basis names, from the payslip. */
  base: Fils;
  /** "Taken from: basic" */
  takenFrom: string;
  trace: TraceLine;
}

export const takenFromText = (b: DeductionBasis): string =>
  `Taken from: ${b}`;

function check(i: BasisInput): void {
  if (!DEDUCTION_BASES.includes(i.basis)) {
    throw new EngineError("INVALID_PARAM", "unknown deduction basis",
      { basis: String(i.basis) });
  }
  if (i.rule.type === "percent" &&
    (i.rule.bps < 0n || i.rule.bps > 10000n)) {
    throw new EngineError("INVALID_PARAM", "a percentage of a basis " +
      "must be 0 to 100%", { bps: String(i.rule.bps) });
  }
  if (i.rule.type === "fixed" && i.rule.amount < 0n) {
    throw new EngineError("INVALID_PARAM", "a deduction cannot be " +
      "negative", { amount: String(i.rule.amount) });
  }
  for (const k of DEDUCTION_BASES) {
    if (i.figures[k] < 0n) {
      throw new EngineError("INVALID_PARAM", `${k} cannot be negative`,
        { [k]: String(i.figures[k]) });
    }
  }
}

/** The amount a deduction asks for, from the basis the policy names. */
export function deductionByBasis(i: BasisInput): BasisResult {
  check(i);
  const base = i.figures[i.basis];
  const amount = i.rule.type === "fixed" ? i.rule.amount
    : mulDiv(base, i.rule.bps, 10000n, i.rounding ?? "DOWN");
  const trace: TraceLine = {
    id: `basis.${i.kind}#${i.ref}`,
    label: `Basis of the ${i.kind} deduction ${i.ref}`,
    formula: i.rule.type === "fixed"
      ? "fixed amount; the basis is recorded, not used in the sum"
      : "basis * percentage / 10000, rounded " +
        ((i.rounding ?? "DOWN") === "DOWN" ? "down" : String(i.rounding)),
    inputs: { basis: i.basis, base: String(base),
      basic: String(i.figures.basic), gross: String(i.figures.gross),
      net: String(i.figures.net),
      ...(i.rule.type === "percent" ? { bps: String(i.rule.bps) }
        : { fixed: String(i.rule.amount) }) },
    result: String(amount), rules: [] };
  return { amount: fils(amount), basis: i.basis, base,
    takenFrom: takenFromText(i.basis), trace };
}
