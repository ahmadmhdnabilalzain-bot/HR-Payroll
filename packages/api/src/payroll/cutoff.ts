import type { Period } from "@payroll/contract";

/**
 * Pure: the end of the last day (Dubai time) on which an entry still
 * goes into `period`'s payroll, from the company's cut-off day of the
 * next month (LEDGER 24bj 1, 24bo). Null when no day is set.
 */
export function cutoffInstant(p: Period, day: number | null)
  : string | null {
  if (day === null) return null;
  const year = p.month === 12 ? p.year + 1 : p.year;
  const month = p.month === 12 ? 1 : p.month + 1;
  const two = (n: number) => String(n).padStart(2, "0");
  return new Date(`${year}-${two(month)}-${two(day)}T23:59:59.999+04:00`)
    .toISOString();
}

/**
 * Pure: the moment a new run reads its inputs as of: the earliest of
 * now, the cut-off, and the first time this month was calculated (a
 * voided draft included), so making the run again never pulls in an
 * entry recorded after the month was first calculated.
 */
export function inputsAsOf(now: Date, p: Period, cutoffDay: number | null,
  firstCalculated: Date | null): string {
  const c = [now.toISOString()];
  const cut = cutoffInstant(p, cutoffDay);
  if (cut !== null) c.push(cut);
  if (firstCalculated !== null) c.push(firstCalculated.toISOString());
  return c.sort()[0]!;
}
