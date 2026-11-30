import type { Asset, Fils } from "./model";
import { addMonths, monthIndex, monthOf, monthsBetween } from "./months";

type Plan = Pick<Asset, "acquired" | "cost" | "residual" | "life"> &
  Partial<Pick<Asset, "disposal">>;

/** What is written off over the life: cost less residual. */
export const depreciable = (a: Pick<Asset, "cost" | "residual">): Fils =>
  a.cost - a.residual;

/**
 * The rounding rule, by name: "final-month remainder". Every month but
 * the last takes the base divided by the life, rounded down to whole
 * fils; the last month takes what is left, so the months add up to the
 * base exactly (the last is never less than the others and at most
 * life - 1 fils more).
 */
export function monthlyAmounts(a: Pick<Asset, "cost" | "residual" |
  "life">): { each: Fils; last: Fils } {
  const base = depreciable(a);
  const each = Math.floor(base / a.life);
  return { each, last: base - each * (a.life - 1) };
}

/** The month index inside the life (0 = the acquisition month). */
export const stepOf = (a: Plan, month: string): number =>
  monthIndex(month) - monthIndex(monthOf(a.acquired));

/** The last month the asset is depreciated: its life, or the month of
 * its disposal if that is sooner. */
export function lastMonth(a: Plan): string {
  const m = addMonths(monthOf(a.acquired), a.life - 1);
  const d = a.disposal?.date;
  return d === undefined || monthOf(d) > m ? m : monthOf(d);
}

/** One month's charge: 0 before the acquisition month, after the
 * life, and after the disposal month. */
export function depForMonth(a: Plan, month: string): Fils {
  const i = stepOf(a, month);
  if (i < 0 || i >= a.life) return 0;
  if (a.disposal != null && month > monthOf(a.disposal.date)) return 0;
  const m = monthlyAmounts(a);
  return i === a.life - 1 ? m.last : m.each;
}

export interface ScheduleRow {
  month: string;
  amount: Fils;
  accumulated: Fils;
  /** Net book value at the end of the month. */
  nbv: Fils;
}

/** The whole schedule, first month to the last month charged. */
export function scheduleOf(a: Plan): ScheduleRow[] {
  let acc = 0;
  return monthsBetween(monthOf(a.acquired), lastMonth(a)).map((month) => {
    const amount = depForMonth(a, month);
    acc += amount;
    return { month, amount, accumulated: acc, nbv: a.cost - acc };
  });
}

/** Accumulated depreciation by the end of a month, from the schedule. */
export function accumulatedTo(a: Plan, month: string): Fils {
  return scheduleOf(a).filter((r) => r.month <= month)
    .reduce((n, r) => n + r.amount, 0);
}

/** True once the whole base has been charged. */
export const fullyDepreciated = (a: Plan, month: string): boolean =>
  stepOf(a, month) >= a.life - 1;
