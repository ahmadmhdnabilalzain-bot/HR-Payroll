import { addDays, daysBetween, fils, type Fils } from "@payroll/engine";
import type { PayMode, Policy, SuspSlice, Suspension } from "./state";

/**
 * The pay effect of a suspension, as a figure (PEO-025). It follows the
 * client's own policy (a setting HR saves, versioned; "no change" until
 * the client chooses) and is NOT applied to the pay run: the pay run can
 * read `suspensionPayEffect` later. Pure: no clock, no random source.
 */
export interface PayEffect {
  month: string;
  employeeId: string;
  mode: PayMode;
  version: number;
  divisor: number;
  /** The monthly gross the effect was worked from. */
  gross: Fils;
  /** Whole days suspended in the month (at most the divisor). */
  days: number;
  /** One day's rate: gross over the divisor, to the fils. */
  daily: Fils;
  /** What those days would have paid in full. */
  suspendedPay: Fils;
  /** Taken off the month's gross (half pay, unpaid). */
  reduction: Fils;
  /** Held back for the review, to be released or not later. */
  held: Fils;
  /** Gross less the reduction (the held part is still counted). */
  after: Fils;
}

/** Share of a suspended day that is NOT paid, in percent, per mode. */
export const UNPAID_PERCENT: Record<PayMode, number> = { none: 0,
  full: 0, half: 50, unpaid: 100, hold: 0 };

export const monthStart = (month: string): string => `${month}-01`;

export function nextMonth(month: string): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export const daysInMonth = (month: string): number =>
  daysBetween(monthStart(month), monthStart(nextMonth(month)));

/** Days of one suspension inside a month (the first day not suspended
 * is `endedOn`; one still in force runs to the month's end; the review
 * date is a reminder and never ends it). Not signed off: none. */
export function daysIn(c: Suspension, month: string): number {
  if (c.signedOn === null) return 0;
  const from = monthStart(month) > c.start ? monthStart(month) : c.start;
  const m1 = monthStart(nextMonth(month));
  const to = c.endedOn !== null && c.endedOn < m1 ? c.endedOn : m1;
  return Math.max(0, daysBetween(from, to));
}

/** Round half up: a / b for positive bigints. */
const div = (a: bigint, b: bigint): bigint => (2n * a + b) / (2n * b);

/** The pure core: gross, days and the policy to a figure. */
export function payEffectOf(p: { employeeId: string; month: string;
  gross: Fils; days: number; policy: Policy }): PayEffect {
  const { policy, gross } = p;
  const divisor = BigInt(policy.divisor);
  const days = Math.min(Math.max(0, p.days), policy.divisor);
  const suspendedPay = fils(div(gross * BigInt(days), divisor));
  const cut = BigInt(UNPAID_PERCENT[policy.mode]);
  const reduction = fils(div(gross * BigInt(days) * cut,
    divisor * 100n));
  const held = policy.mode === "hold" ? suspendedPay : fils(0n);
  return { month: p.month, employeeId: p.employeeId, mode: policy.mode,
    version: policy.version, divisor: policy.divisor, gross, days,
    daily: fils(div(gross, divisor)), suspendedPay, reduction, held,
    after: fils(gross - reduction) };
}

/** The port the pay run can read later: the pay effect of one person
 * for one month (`YYYY-MM`), from the slice and the monthly gross held
 * for them. Nothing calls it from the pay run today. */
export function suspensionPayEffect(state: SuspSlice, employeeId: string,
  month: string, gross: Fils): PayEffect {
  const days = state.suspCases.filter((c) => c.employeeId === employeeId)
    .reduce((n, c) => n + daysIn(c, month), 0);
  return payEffectOf({ employeeId, month, gross, days,
    policy: state.suspPolicy });
}

/** The last day suspended inside a month, for the page's wording. */
export const lastDay = (month: string): string =>
  addDays(monthStart(nextMonth(month)), -1);
