import { Prisma } from "@prisma/client";
import { ensure } from "@/server/core/errors";
import { D, round2, type Decimal, type DecimalInput } from "@/server/money";

/**
 * Loan and salary advance arithmetic. A loan is recovered by a fixed monthly instalment from its
 * first payroll month until the balance is cleared; the last instalment is whatever is left, so
 * rounding never leaves a few fils behind. Early repayments lower the balance and shorten the
 * schedule; the instalment stays the same.
 */

export const MAX_INSTALMENTS = 60;
/** Share of a month's wage that loan instalments should not exceed (Decree-Law 33 of 2021 practice: 20%). */
export const LOAN_DEDUCTION_LIMIT = D("0.20");

/**
 * The monthly instalment: the amount split evenly, rounded up to the fils so the loan is cleared
 * in the number of instalments agreed (the last one is slightly smaller).
 */
export function instalmentFor(amount: DecimalInput, instalments: number): Decimal {
  ensure(Number.isInteger(instalments) && instalments >= 1 && instalments <= MAX_INSTALMENTS, `Instalments must be a whole number from 1 to ${MAX_INSTALMENTS}.`);
  const total = round2(amount);
  ensure(total.greaterThan(0), "The amount must be more than zero.");
  return total.dividedBy(instalments).toDecimalPlaces(2, Prisma.Decimal.ROUND_UP);
}

/** "Month n after (year, month)". */
export function addMonths(year: number, month: number, count: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + count;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export type ScheduleRow = { year: number; month: number; amount: Decimal; balanceAfter: Decimal };

/** The instalments still to come from `from`, until the balance is cleared. */
export function projectedSchedule(outstanding: DecimalInput, instalment: DecimalInput, from: { year: number; month: number }): ScheduleRow[] {
  let balance = round2(outstanding);
  const step = round2(instalment);
  const rows: ScheduleRow[] = [];
  if (!step.greaterThan(0)) return rows;
  for (let i = 0; balance.greaterThan(0) && i < MAX_INSTALMENTS * 2; i += 1) {
    const amount = balance.lessThan(step) ? balance : step;
    balance = balance.minus(amount);
    rows.push({ ...addMonths(from.year, from.month, i), amount, balanceAfter: balance });
  }
  return rows;
}

/** The instalment due in a payroll month: nothing before the first month, then the instalment or the balance if smaller. */
export function instalmentDue(
  loan: { outstanding: DecimalInput; instalmentAmount: DecimalInput; startYear: number; startMonth: number },
  year: number,
  month: number,
): Decimal {
  if (year * 12 + month < loan.startYear * 12 + loan.startMonth) return D(0);
  const outstanding = round2(loan.outstanding);
  const step = round2(loan.instalmentAmount);
  return outstanding.lessThan(step) ? outstanding : step;
}

/**
 * Shares out what can be withheld this month among the employee's instalments, oldest loan first,
 * so the deductions never take the net pay below zero.
 */
export function capInstalments<T extends { amount: Decimal }>(instalments: T[], available: DecimalInput): T[] {
  let left = D(available);
  return instalments.map((item) => {
    const amount = left.lessThan(item.amount) ? (left.isNegative() ? D(0) : left) : item.amount;
    left = left.minus(amount);
    return { ...item, amount };
  });
}
