import { daysInMonth, parseIsoDate } from "./dates";
import { EngineError } from "./errors";

/**
 * Unused annual leave at the end of service, as an exact share of a day
 * (`num / den`). Nothing is rounded here: pay is rounded once, in fils,
 * by `calculateSettlement` (LEDGER 24bg).
 *
 * Source: Federal Decree-Law 33 of 2021, Article 29(1)(c) gives "a leave
 * for parts of the last year he spent at work, in the event that his
 * service ends before using his annual leave balance"; Article 29(9)
 * pays the days "regardless of their duration"; Executive Regulation
 * Article 19(2) pays the cash equivalent of the balance by basic
 * salary. The law names no method and no rounding of days, so the
 * accrual below is a stated reading (a convention), not a sourced
 * figure, and a share of a day is payable: rounding the days would add
 * a rule the law does not carry.
 */
export interface LeaveShare { num: bigint; den: bigint }

export interface UnusedLeaveInput {
  joiningDate: string;
  lastWorkingDate: string;
  /** Days a year (30 under Article 29(1)(a)). */
  annualDays: number;
  /** Approved annual leave taken in the year of leaving, in halves. */
  takenHalves: number;
}

export interface UnusedLeave extends LeaveShare {
  fullMonths: number;
  daysInLastMonth: number;
  workedInLastMonth: number;
  takenDays: number;
}

/**
 * Accrual through the last working day: `annualDays` a year, each full
 * month of the year credited, and the month of leaving credited by the
 * days worked in it (15 of 31); annual leave taken that year is
 * subtracted; never below nothing. Covers service of a full year or
 * more only: Article 29(1)(b) (two days a month for six to twelve
 * months) is a different rule and is refused here
 * (`LEAVE_ACCRUAL_NOT_COVERED`), as are carried days and adjustments,
 * which the caller must know are absent (see the API loader).
 */
export function unusedLeaveAtExit(i: UnusedLeaveInput): UnusedLeave {
  const last = parseIsoDate(i.lastWorkingDate, "lastWorkingDate");
  const joined = parseIsoDate(i.joiningDate, "joiningDate");
  const anniversary = (joined.y + 1) * 10000 + joined.m * 100 + joined.d;
  if (last.y * 10000 + last.m * 100 + last.d < anniversary) {
    throw new EngineError("LEAVE_ACCRUAL_NOT_COVERED",
      "unused leave at exit is derived only for service of a full year " +
      "or more (Article 29(1)(a)); enter the days", {
        joiningDate: i.joiningDate, lastWorkingDate: i.lastWorkingDate });
  }
  const fromMonth = joined.y < last.y ? 1 : joined.m + 1;
  const fullMonths = Math.max(0, last.m - fromMonth);
  const dim = daysInMonth(last.y, last.m);
  const den = BigInt(12 * dim);
  const accrued = BigInt(i.annualDays) * BigInt(fullMonths * dim + last.d);
  const num = accrued - BigInt(i.takenHalves) * BigInt(6 * dim);
  return { num: num < 0n ? 0n : num, den, fullMonths,
    daysInLastMonth: dim, workedInLastMonth: last.d,
    takenDays: i.takenHalves / 2 };
}

/** Days for display only, two decimals, half up. Never used to pay. */
export function leaveDaysShown(u: LeaveShare): number {
  const hundredths = (u.num * 200n + u.den) / (2n * u.den);
  return Number(hundredths) / 100;
}
