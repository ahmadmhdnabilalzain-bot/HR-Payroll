import { fils, type Fils } from "../money";

/**
 * Price a mileage line: kilometres times the company's rate per
 * kilometre, in whole fils, rounded half up. The distance may carry
 * decimals (read as thousandths of a km); the rate is whole fils.
 */
export function priceMileage(p: { km: number; perKmFils: number | bigint })
  : Fils {
  const milli = BigInt(Math.round(p.km * 1000));
  const rate = BigInt(p.perKmFils);
  if (milli < 0n || rate < 0n) return fils(0n);
  return fils((milli * rate + 500n) / 1000n);
}

export type DistanceFlag = "distance-adjusted" | "none";

export interface AdjustResult {
  adjusted: boolean;
  flag: DistanceFlag;
  /** True when the distance differs and no reason was given. */
  needsReason: boolean;
  /** The distance the claim carries, or null while it is refused. */
  km: number | null;
}

/**
 * The claimant may change the computed distance, but only with a reason.
 * The flag is set only when the entered km differs from the computed
 * km; an empty (or blank) reason refuses the change.
 */
export function adjustDistance(p: { computedKm: number;
  enteredKm: number | null; reason: string }): AdjustResult {
  const km = p.enteredKm;
  if (km === null || km === p.computedKm) {
    return { adjusted: false, flag: "none", needsReason: false,
      km: p.computedKm };
  }
  if (!Number.isFinite(km) || km <= 0) {
    return { adjusted: false, flag: "none", needsReason: false,
      km: null };
  }
  if (p.reason.trim() === "") {
    return { adjusted: false, flag: "none", needsReason: true, km: null };
  }
  return { adjusted: true, flag: "distance-adjusted", needsReason: false,
    km };
}
