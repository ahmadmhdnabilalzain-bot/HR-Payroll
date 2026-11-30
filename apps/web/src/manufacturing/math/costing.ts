import { EngineError } from "@payroll/engine";
import { mulDiv, whole } from "./routing";

/** The four cost heads of a made part, in fils. */
export interface Heads {
  material: number;
  labour: number;
  overhead: number;
  subcontract: number;
}

export const standardCost = (h: Heads): number =>
  whole(h.material, "material") + whole(h.labour, "labour") +
  whole(h.overhead, "overhead") + whole(h.subcontract, "subcontract");

/** Cost absorbed into the order for time worked, at a standard rate. */
export const absorb = (minutes: number, ratePerHour: number): number =>
  mulDiv(whole(minutes, "minutes"), whole(ratePerHour, "rate"), 60);

/** Cost per unit, rounded half up; a zero quantity is refused. */
export function unitCostOf(total: number, qty: number): number {
  if (!Number.isSafeInteger(qty) || qty <= 0) {
    throw new EngineError("BAD_QTY", "quantity must be at least 1");
  }
  return mulDiv(total, 1, qty);
}

export interface VarianceIn {
  goodQty: number;
  stdPerUnit: Heads;
  actual: Heads;
  /** Units scrapped; their material at standard is the scrap loss. */
  scrapQty?: number;
}

export interface Variance {
  /** Material used beyond standard, other than scrap. */
  materialUsage: number;
  /** Labour and overhead beyond standard (time, not rate). */
  conversion: number;
  subcontract: number;
  /** Part of the material excess explained by scrapped units. */
  scrapLoss: number;
  /** Actual less the standard of the good output; + is adverse. */
  total: number;
}

/**
 * Standard against actual for an order. Work in progress is relieved
 * at the standard of the GOOD units only, so everything spent on
 * scrap or slow work shows as variance. The parts always add up to the
 * total: scrap loss is carved out of the material excess, never added.
 */
export function variance(v: VarianceIn): Variance {
  whole(v.goodQty, "goodQty");
  const s = v.stdPerUnit;
  const a = v.actual;
  const matVar = whole(a.material, "material") - v.goodQty * s.material;
  const conversion = a.labour + a.overhead -
    v.goodQty * (s.labour + s.overhead);
  const subcontract = a.subcontract - v.goodQty * s.subcontract;
  const scrapQty = whole(v.scrapQty ?? 0, "scrapQty");
  const scrapLoss = Math.min(Math.max(matVar, 0), scrapQty * s.material);
  const total = standardCost(a) - v.goodQty * standardCost(s);
  return { materialUsage: matVar - scrapLoss, conversion, subcontract,
    scrapLoss, total };
}
