import type { DeductionBasis, DeductionLineKind } from "@payroll/engine";

/**
 * Deduction basis (PAY-032), the pure part: the company's deduction
 * types, a policy per type and the plain maths of what a policy asks.
 * No React, no clock, no store: the pay engine does the sums
 * (`deductionByBasis`, then the payslip's Article 25 caps).
 *
 * A type with no basis chosen is "current": the deduction stays the
 * fixed sum it was asked as, with its Article 25 limit read from the
 * earned wage. That is what the engine does today, so the default story
 * is untouched. A basis plus a percentage asks for that share of the
 * basic, the gross or the net before this deduction instead.
 */
export type DedType = "fine" | "loan" | "advance" | "correction" |
  "other";

export const DED_TYPES: readonly DedType[] = ["fine", "loan", "advance",
  "correction", "other"];

/** The engine's deduction kinds each type stands for. */
export const KIND_TYPE: Record<DeductionLineKind, DedType | null> = {
  gpssa: null, violation: "fine", loan: "loan", overpayment: "correction",
  damage: "other", "court-debt": "other", scheme: "other",
};

export type BasisChoice = DeductionBasis | "current";

export interface TypePolicy {
  basis: BasisChoice;
  /** Basis points of the basis (1000 = 10%). Ignored when current. */
  bps: number;
}

export type DedPolicy = Record<DedType, TypePolicy>;

export const CURRENT: TypePolicy = { basis: "current", bps: 0 };

export const DED_DEFAULT: DedPolicy = { fine: CURRENT, loan: CURRENT,
  advance: CURRENT, correction: CURRENT, other: CURRENT };

/** The largest share a policy keeps: all of the basis. */
export const BPS_MAX = 10000;

export const bpsOf = (n: number): number =>
  Number.isFinite(n) ? Math.min(BPS_MAX, Math.max(0, Math.round(n))) : 0;

/** "12.5" -> 1250; anything unreadable is 0. */
export const bpsFromPercent = (text: string): number =>
  bpsOf(Number(text.replace(",", ".")) * 100);

export const percentText = (bps: number): string =>
  String(bps / 100);

export const isCurrent = (p: TypePolicy): boolean =>
  p.basis === "current";

/** Any type moves a pay figure. */
export const dedIsOn = (p: DedPolicy): boolean =>
  DED_TYPES.some((t) => !isCurrent(p[t]));

export const normalise = (p: Partial<DedPolicy>): DedPolicy => {
  const out = { ...DED_DEFAULT };
  for (const t of DED_TYPES) {
    const v = p[t];
    if (v !== undefined) out[t] = v.basis === "current" ? CURRENT
      : { basis: v.basis, bps: bpsOf(v.bps) };
  }
  return out;
};
