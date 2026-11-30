import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";
import type { TraceLine } from "../trace-types";

/**
 * Selective payment (PAY-049): pay some of a person's net now, hold
 * the rest until it is released. Pure fils arithmetic, no clock. The
 * invariant is `now + held === net`: nothing is created or lost.
 *
 * The amount now must be above zero and below the net: all of it is a
 * normal payment, none of it is the existing whole-salary hold, so
 * both are refused here with a code the caller can tell apart.
 */
export interface NetSplit {
  net: Fils;
  now: Fils;
  held: Fils;
  /** The percent asked, in basis points, when it was a percent. */
  basisPoints: bigint | null;
  trace: TraceLine[];
}

function check(net: Fils, now: bigint): void {
  if (net <= 0n) {
    throw new EngineError("SPLIT_NO_NET",
      "There is no net pay to split", { net: String(net) });
  }
  if (now <= 0n) {
    throw new EngineError("SPLIT_NOW_TOO_LOW",
      "The amount to pay now must be more than nothing; to keep all of " +
      "it back use a salary hold", { now: String(now) });
  }
  if (now >= net) {
    throw new EngineError("SPLIT_NOW_TOO_HIGH",
      "The amount to pay now must be less than the net pay; to pay all " +
      "of it, do not split", { now: String(now), net: String(net) });
  }
}

function result(net: Fils, now: Fils, basisPoints: bigint | null)
  : NetSplit {
  const held = fils(net - now);
  const trace: TraceLine[] = [{ id: "selpay.split",
    label: "Pay part now, hold the rest",
    formula: basisPoints === null ? "held = net - now"
      : "now = net x percent, rounded half up to the fils; held = net - now",
    inputs: { net: String(net), ...(basisPoints === null ? {}
      : { basisPoints: String(basisPoints) }) },
    result: `now ${now}, held ${held}`, rules: [] }];
  return { net, now, held, basisPoints, trace };
}

/** Split by the amount to pay now (fils). */
export function splitNet(net: Fils, nowAmount: Fils): NetSplit {
  check(net, nowAmount);
  return result(net, nowAmount, null);
}

/** Split by a percent to pay now, in basis points (5000 = 50%). */
export function splitNetPercent(net: Fils, basisPoints: bigint): NetSplit {
  if (basisPoints <= 0n || basisPoints >= 10000n) {
    throw new EngineError("SPLIT_PERCENT_RANGE",
      "The percent to pay now must be above 0 and below 100",
      { basisPoints: String(basisPoints) });
  }
  const now = mulDiv(net, basisPoints, 10000n, "HALF_UP");
  check(net, now);
  return result(net, now, basisPoints);
}

/** What a split leaves for a person not split: all now, none held. */
export const noSplit = (net: Fils): NetSplit => ({ net, now: net,
  held: fils(0n), basisPoints: null, trace: [] });
