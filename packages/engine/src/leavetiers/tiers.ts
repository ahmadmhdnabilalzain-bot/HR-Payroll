import { LEAVE_TIER_PACKS } from "../rules/leave-tiers-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";

/**
 * Pay while on leave by the day of the year it falls on. Pay percent
 * per tier feeds payroll as unpaid-day equivalents. The table is data
 * in the `leave-tiers` rule pack (a convention, see the pack); nothing
 * here changes an existing balance or the payroll pack's own steps.
 */
export type PayTier =
  { fromDay: number; toDay: number | null; payPercent: number };

export const FULL_PAY = 100;

/** Builds the tier list from the pack in force on a date. */
export function tiersFromPack(
  onDate: string,
  overrides?: Record<string, ParamValue>,
): PayTier[] {
  const pack = selectPack(LEAVE_TIER_PACKS, onDate);
  const n = (k: string): number =>
    Number(requireParam(pack, k, overrides).value);
  const tiers: PayTier[] = [];
  let from = 1;
  for (const i of [1, 2, 3]) {
    const to = n(`tier${i}ToDay`);
    const payPercent = n(`tier${i}PayPercent`);
    tiers.push({ fromDay: from, toDay: to, payPercent });
    from = to + 1;
  }
  return tiers;
}

/** Percent of pay for the `dayNumber`-th day of leave in the year. */
export function payPercentForDay(tiers: PayTier[], dayNumber: number): number {
  const tier = tiers.find((t) =>
    dayNumber >= t.fromDay && (t.toDay === null || dayNumber <= t.toDay));
  return tier ? tier.payPercent : FULL_PAY;
}

export type TierSplit = { percent: number; days: number };

/** Splits `days` of leave after `daysAlreadyTaken` into days per percent. */
export function splitByTier(
  tiers: PayTier[],
  daysAlreadyTaken: number,
  days: number,
): TierSplit[] {
  const split: TierSplit[] = [];
  for (let i = 1; i <= days; i += 1) {
    const percent = payPercentForDay(tiers, daysAlreadyTaken + i);
    const last = split[split.length - 1];
    if (last && last.percent === percent) last.days += 1;
    else split.push({ percent, days: 1 });
  }
  return split;
}

/**
 * Unpaid-day equivalent in hundredths of a day (a day at 50 percent
 * pay counts as 50 hundredths unpaid). Integer, no fractions.
 */
export function unpaidHundredths(split: TierSplit[]): number {
  return split.reduce((t, s) => t + s.days * (FULL_PAY - s.percent), 0);
}
