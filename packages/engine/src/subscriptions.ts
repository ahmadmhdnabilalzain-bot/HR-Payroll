import { addMonthsClamped } from "./employment/calendar";
import { addDays, daysBetween, formatIsoDate, parseIsoDate } from "./dates";

/**
 * Subscription and recurring billing arithmetic, pure and in whole
 * fils (integers, never floats). Used by the web demo store and by
 * anything that must agree with it. No clock, no file, no network: every
 * date is an argument.
 *
 * Rounding rule (one rule, stated once): a share of an amount is worked
 * out as amount times part over whole, rounded half up to a whole fil.
 * Wherever a total is split, the last part takes what is left, so the
 * parts always add back to the total exactly.
 */
export type SubCycle = "monthly" | "quarterly" | "annual";

export const CYCLE_MONTHS: Readonly<Record<SubCycle, number>> = {
  monthly: 1, quarterly: 3, annual: 12 };

/** `a / b` rounded half up, for a at least 0 and b above 0. */
export function roundDiv(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b <= 0) {
    throw new RangeError("subscriptions: bad division");
  }
  return Math.floor((2 * a + b) / (2 * b));
}

/** `amount * part / whole`, rounded half up; the product must be safe. */
export function share(amount: number, part: number, whole: number): number {
  const p = amount * part;
  if (!Number.isSafeInteger(p)) throw new RangeError("subscriptions: too big");
  return roundDiv(p, whole);
}

/** What one cycle costs per year, exactly (price times 12 over months). */
export function annualised(price: number, cycle: SubCycle): number {
  return (price * 12) / CYCLE_MONTHS[cycle];
}

/** The monthly recurring revenue of one contract, in whole fils. */
export function monthlyOf(price: number, cycle: SubCycle): number {
  return roundDiv(annualised(price, cycle), 12);
}

/** Where billing period number `k` (from 0) of a contract starts. */
export function periodStart(anchor: string, cycle: SubCycle, k: number)
  : string {
  return addMonthsClamped(anchor, k * CYCLE_MONTHS[cycle]);
}

export interface BillPeriod {
  from: string;
  /** Exclusive: the first day after the period. */
  to: string;
  /** The full cycle's end, before a short last period is cut at the term. */
  fullTo: string;
  /** The price for these days: the whole price, or a share for a short one. */
  net: number;
}

/**
 * Billing period number `k`, cut at the contract's end date when the term
 * is not a whole number of cycles. A short period is charged for the days
 * it has, as a share of a full cycle.
 */
export function billPeriod(anchor: string, cycle: SubCycle, price: number,
  k: number, end: string): BillPeriod | null {
  const from = periodStart(anchor, cycle, k);
  if (daysBetween(from, end) <= 0) return null;
  const fullTo = periodStart(anchor, cycle, k + 1);
  const to = daysBetween(fullTo, end) < 0 ? end : fullTo;
  if (to === fullTo) return { from, to, fullTo, net: price };
  return { from, to, fullTo, net: share(price,
    daysBetween(from, to), daysBetween(from, fullTo)) };
}

export interface ChangeCharge {
  unusedDays: number;
  totalDays: number;
  /** The old plan's unused share, handed back. */
  credit: number;
  /** The new plan's share for the same days. */
  charge: number;
  /** charge less credit: above 0 is billed now, below 0 is carried. */
  difference: number;
}

/**
 * A change of plan part-way through a billed period: the unused days at
 * the old price are credited and the same days at the new price are
 * charged. The change day is the first day of the new plan.
 */
export function changeCharge(o: { oldPrice: number; newPrice: number;
  from: string; to: string; on: string }): ChangeCharge {
  const total = daysBetween(o.from, o.to);
  const unused = Math.max(0, Math.min(total, daysBetween(o.on, o.to)));
  if (total <= 0) return { unusedDays: 0, totalDays: 0, credit: 0,
    charge: 0, difference: 0 };
  const credit = share(o.oldPrice, unused, total);
  const charge = share(o.newPrice, unused, total);
  return { unusedDays: unused, totalDays: total, credit, charge,
    difference: charge - credit };
}

export interface RevenuePart {
  /** "2026-12". */
  month: string;
  /** The day this part is booked: the month's last service day. */
  date: string;
  days: number;
  amount: number;
}

const monthKey = (day: string): string => day.slice(0, 7);

/**
 * Revenue spread over the days of a service period, one part per calendar
 * month it touches. Cumulative rounding: part n is the rounded running
 * share less what came before, so the parts add up to the net exactly and
 * the last month takes the remainder. `to` is exclusive.
 */
export function spreadRevenue(net: number, from: string, to: string)
  : RevenuePart[] {
  const total = daysBetween(from, to);
  if (total <= 0 || net < 0) return [];
  const out: RevenuePart[] = [];
  let cursor = from;
  let cum = 0;
  let given = 0;
  while (daysBetween(cursor, to) > 0) {
    const { y, m } = parseIsoDate(cursor);
    const nextMonth = formatIsoDate(m === 12 ? { y: y + 1, m: 1, d: 1 }
      : { y, m: m + 1, d: 1 });
    const stop = daysBetween(nextMonth, to) < 0 ? to : nextMonth;
    const days = daysBetween(cursor, stop);
    cum += days;
    const run = cum === total ? net : share(net, cum, total);
    out.push({ month: monthKey(cursor), date: addDays(stop, -1), days,
      amount: run - given });
    given = run;
    cursor = stop;
  }
  return out;
}

/** Churn in basis points: lost over the start count, rounded. */
export function churnBp(lost: number, atStart: number): number | null {
  if (atStart <= 0) return null;
  return roundDiv(lost * 10_000, atStart);
}
