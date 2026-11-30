import {
  splitByTier, tiersFromPack, unpaidHundredths,
} from "@payroll/engine/leavetiers";

/**
 * Optional: unpaid-day equivalent of a leave spell by the tier table
 * in the `leave-tiers` rule pack (a convention, not law). Nothing
 * calls this; balances and payroll keep their own rules. Returns
 * hundredths of an unpaid day.
 */
export function tierUnpaidHundredths(onDate: string,
  daysAlreadyTaken: number, days: number): number {
  const tiers = tiersFromPack(onDate);
  return unpaidHundredths(splitByTier(tiers, daysAlreadyTaken, days));
}
