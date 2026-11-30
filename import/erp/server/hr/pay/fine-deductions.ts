import { D, round2, sum, type Decimal } from "@/server/money";
import type { ComponentDraft } from "./payroll-extras";

/**
 * How traffic charges recharged to a driver land on one payslip. The company has already paid
 * the charge, so it is a deduction taken oldest charge first and only as far as three limits allow:
 * - the month's net pay;
 * - all deductions of the month together stay within half the wage (Decree-Law 33 of 2021, Art 25(2),
 *   read 2026-11-22, knowledge base uae-labour-wps-payroll.md section 7);
 * - fines in one month stay within the company's monthly fine limit: a percentage of the wage
 *   (default 5%, the lower reading of Art 25(1) until counsel confirms) or a number of days' wage
 *   (wage / 30 per day, for example 5 days once Art 25(1)(h) is confirmed to cover traffic fines).
 * What cannot be taken stays on the charge and is carried to the next month's payroll.
 * Pure arithmetic, so the rule can be tested without a database.
 */

/** A paid charge not yet fully recovered from the driver. */
export type PendingFine = {
  chargeId: string;
  /** What the payslip line is called, for example "Traffic fine DXB-RTA-88123401, 10 Nov". */
  label: string;
  remaining: Decimal;
};

/** The legal and company limits on a month's fine deductions. */
export type FineLimits = {
  /** The month's wage (gross pay of the payslip). */
  monthlyWage: Decimal;
  /** Every other deduction on the payslip (elements, loan instalments, attendance corrections). */
  otherDeductions: Decimal;
  /** Monthly fine limit as a percentage of the wage (default 5). */
  capPercent: Decimal;
  /** Monthly fine limit in days' wage; replaces the percentage when set. */
  capDays: Decimal | null;
};

/** Default monthly fine limit, percent of the wage, until the company sets its own. */
export const DEFAULT_FINE_CAP_PERCENT = 5;

/** Half the wage: the ceiling of all deductions in one month together (Art 25(2)). */
const TOTAL_DEDUCTION_SHARE = 0.5;

export type FinePlan = { lines: ComponentDraft[]; total: Decimal; carriedTotal: Decimal; fineLimit: Decimal | null };

/** The monthly fine limit in AED for this wage. */
export function monthlyFineLimit(limits: FineLimits): Decimal {
  const wage = D(limits.monthlyWage);
  if (wage.lessThanOrEqualTo(0)) return D(0);
  return round2(limits.capDays ? wage.dividedBy(30).times(limits.capDays) : wage.times(limits.capPercent).dividedBy(100));
}

function lineFor(fine: PendingFine, taken: Decimal, limit: Decimal | null): ComponentDraft {
  const carried = fine.remaining.minus(taken);
  const cap = limit ? ` (monthly fine limit AED ${limit.toFixed(2)})` : "";
  const partial = carried.isZero()
    ? ""
    : `: AED ${taken.toFixed(2)} of AED ${fine.remaining.toFixed(2)} taken${cap}, AED ${carried.toFixed(2)} carried to next month`;
  return { kind: "TRAFFIC_FINE", label: `${fine.label}${partial}`, amount: taken, trafficChargeId: fine.chargeId };
}

/** The most the month's fines may take: net pay, then (with limits) the fine limit and half the wage less other deductions. */
function startingRoom(netBefore: Decimal, limits: FineLimits | undefined): { room: Decimal; limit: Decimal | null } {
  const net = D(netBefore).isNegative() ? D(0) : D(netBefore);
  if (!limits) return { room: net, limit: null };
  const limit = monthlyFineLimit(limits);
  const halfLeft = D(limits.monthlyWage).times(TOTAL_DEDUCTION_SHARE).minus(limits.otherDeductions);
  const room = [net, limit, halfLeft.isNegative() ? D(0) : halfLeft].reduce((a, b) => (b.lessThan(a) ? b : a));
  return { room: round2(room), limit };
}

/** Splits `pending` into deduction lines. `netBefore` is the net pay left once every other deduction is taken. */
export function planFineDeductions(pending: PendingFine[], netBefore: Decimal, limits?: FineLimits): FinePlan {
  const start = startingRoom(netBefore, limits);
  let room = start.room;
  const lines: ComponentDraft[] = [];
  let carriedTotal = D(0);
  for (const fine of pending) {
    const taken = round2(room.lessThan(fine.remaining) ? room : fine.remaining);
    room = room.minus(taken);
    carriedTotal = carriedTotal.plus(fine.remaining.minus(taken));
    if (!taken.isZero()) lines.push(lineFor(fine, taken, start.limit));
  }
  return { lines, total: sum(lines.map((line) => line.amount)), carriedTotal, fineLimit: start.limit };
}
