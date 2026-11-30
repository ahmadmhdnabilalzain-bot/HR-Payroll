/**
 * Pay while on leave by the day of the year it falls on. Sick leave under UAE Labour Law: the first
 * 15 days at full pay, the next 30 at half pay and the next 45 unpaid. Pay percent per tier feeds
 * payroll as unpaid-day equivalents (a half-pay day is half an unpaid day).
 */
export type PayTier = { fromDay: number; toDay: number | null; payPercent: number };

const FULL_PAY = 100;

/** The percent of pay for the `dayNumber`-th day of leave in the year (1 is the first); full pay when no tier covers it. */
export function payPercentForDay(tiers: PayTier[], dayNumber: number): number {
  const tier = tiers.find((t) => dayNumber >= t.fromDay && (t.toDay === null || dayNumber <= t.toDay));
  return tier ? tier.payPercent : FULL_PAY;
}

export type TierSplit = { percent: number; days: number };

/** Splits `days` of leave starting after `daysAlreadyTaken` days that year into days per pay percent, in order. */
export function splitByTier(tiers: PayTier[], daysAlreadyTaken: number, days: number): TierSplit[] {
  const split: TierSplit[] = [];
  for (let index = 1; index <= days; index += 1) {
    const percent = payPercentForDay(tiers, daysAlreadyTaken + index);
    const last = split[split.length - 1];
    if (last && last.percent === percent) last.days += 1;
    else split.push({ percent, days: 1 });
  }
  return split;
}

/** Unpaid-day equivalent of a split: a day at 50 percent pay counts as half a day not paid. */
export function unpaidEquivalent(split: TierSplit[]): number {
  return split.reduce((total, part) => total + (part.days * (FULL_PAY - part.percent)) / FULL_PAY, 0);
}

/** The statutory sick-leave scale: 15 days full pay, 30 half pay, 45 unpaid. */
export const SICK_LEAVE_TIERS: PayTier[] = [
  { fromDay: 1, toDay: 15, payPercent: 100 },
  { fromDay: 16, toDay: 45, payPercent: 50 },
  { fromDay: 46, toDay: 90, payPercent: 0 },
];
