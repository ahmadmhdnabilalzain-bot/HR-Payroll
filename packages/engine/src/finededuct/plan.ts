import { EngineError } from "../errors";
import { mulDiv, type Fils } from "../money";
import { FINEDEDUCT_PACKS } from "../rules/finededuct-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";
import type {
  FineCap,
  FineLimits,
  FinePlan,
  FineLine,
  PendingFine,
} from "./types";

const ZERO = 0n as Fils;
const lesser = (a: bigint, b: bigint): Fils => (b < a ? b : a) as Fils;
const whole = (n: number, lo: number, hi: number): boolean =>
  Number.isInteger(n) && n >= lo && n <= hi;

function refuseCap(cap: FineCap | undefined): never {
  throw new EngineError("FINE_CAP_REQUIRED",
    "A monthly fine limit supplied by the company is required",
    { given: cap === undefined ? "none" : cap.kind });
}

/** Refuses a missing or malformed company cap; returns it if sound. */
export function checkFineCap(cap: FineCap | undefined): FineCap {
  if (cap === undefined) return refuseCap(cap);
  if (cap.kind === "bps" && whole(cap.bps, 1, 10000)) return cap;
  if (cap.kind === "days" && whole(cap.days, 1, 31)) return cap;
  return refuseCap(cap);
}

/**
 * The company's monthly fine limit from `ov`. Days win when both are
 * given. With neither, the unsourced pack values throw UNSOURCED_PARAM.
 */
export function resolveFineCap(onDate: string,
  ov?: Record<string, ParamValue>): FineCap {
  const pack = selectPack(FINEDEDUCT_PACKS, onDate);
  if (ov !== undefined && Object.hasOwn(ov, "monthlyFineCapDays")) {
    const days = Number(requireParam(pack, "monthlyFineCapDays", ov).value);
    return checkFineCap({ kind: "days", days });
  }
  const bps = Number(requireParam(pack, "monthlyFineCapBps", ov).value);
  return checkFineCap({ kind: "bps", bps });
}

/** The limits for one payslip: pack figures plus the company's cap. */
export function fineLimitsFor(onDate: string, ov: Record<string, ParamValue>,
  wage: { monthlyWage: Fils; otherDeductions: Fils }): FineLimits {
  const pack = selectPack(FINEDEDUCT_PACKS, onDate);
  return { ...wage, cap: resolveFineCap(onDate, ov),
    overallCapBps: Number(requireParam(pack, "overallDeductionCapBps",
      ov).value),
    daysPerMonth: Number(requireParam(pack, "wageDaysPerMonth", ov).value) };
}

/**
 * The monthly fine limit for this wage, rounded down to the fils (the
 * rounding that never takes more from the worker). Zero for no wage.
 */
export function monthlyFineLimit(limits: FineLimits): Fils {
  const cap = checkFineCap(limits.cap);
  if (limits.monthlyWage <= 0n) return ZERO;
  if (cap.kind === "days") {
    return mulDiv(limits.monthlyWage, BigInt(cap.days),
      BigInt(limits.daysPerMonth), "DOWN");
  }
  return mulDiv(limits.monthlyWage, BigInt(cap.bps), 10000n, "DOWN");
}

/** The most the month's fines may take under the three limits. */
function room(netBefore: Fils, limits: FineLimits): Fils {
  const net = netBefore < 0n ? ZERO : netBefore;
  const half = mulDiv(limits.monthlyWage, BigInt(limits.overallCapBps),
    10000n, "DOWN") - limits.otherDeductions;
  return lesser(lesser(net, monthlyFineLimit(limits)), half < 0n ? 0n : half);
}

/**
 * Splits `pending` into deduction lines, oldest charge first, only as
 * far as net pay, the company's monthly fine limit and the overall
 * ceiling allow. What cannot be taken stays on the charge. Refuses to
 * run when the company has not supplied a monthly fine limit.
 */
export function planFineDeductions(pending: readonly PendingFine[],
  netBefore: Fils, limits: FineLimits): FinePlan {
  const fineLimit = monthlyFineLimit(limits);
  let left = room(netBefore, limits);
  const lines: FineLine[] = [];
  let total = ZERO;
  let carriedTotal = ZERO;
  for (const fine of pending) {
    const taken = lesser(left, fine.remaining);
    left = (left - taken) as Fils;
    const carried = (fine.remaining - taken) as Fils;
    carriedTotal = (carriedTotal + carried) as Fils;
    total = (total + taken) as Fils;
    if (taken > 0n) {
      lines.push({ chargeId: fine.chargeId, label: fine.label, taken,
        remaining: fine.remaining, carried, limit: fineLimit });
    }
  }
  return { lines, total, carriedTotal, fineLimit };
}

/**
 * How one charge would spread over coming months when each month has
 * `monthlyRoom` for it: what is taken in each month and what is left
 * after `maxMonths`. A month with no room takes nothing.
 */
export function spreadOverMonths(remaining: Fils, monthlyRoom: Fils,
  maxMonths: number): { takes: Fils[]; leftover: Fils } {
  if (!whole(maxMonths, 1, 120)) {
    throw new EngineError("FINE_SPREAD_MONTHS_INVALID",
      "Months must be a whole number from 1 to 120",
      { months: String(maxMonths) });
  }
  const takes: Fils[] = [];
  let left = remaining;
  while (left > 0n && monthlyRoom > 0n && takes.length < maxMonths) {
    const take = lesser(left, monthlyRoom);
    takes.push(take);
    left = (left - take) as Fils;
  }
  return { takes, leftover: left };
}
