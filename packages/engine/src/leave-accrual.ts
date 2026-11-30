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
  /** Days a month for service of six to twelve months (Art 29(1)(b)). */
  firstYearDaysPerMonth?: number;
}

export interface UnusedLeave extends LeaveShare {
  fullMonths: number;
  daysInLastMonth: number;
  workedInLastMonth: number;
  takenDays: number;
  /** Days a year the accrual used (24 for the first-year rule). */
  annualDays: number;
  /** True when service is six to twelve months (Art 29(1)(b)). */
  firstYear: boolean;
}

/**
 * Accrual through the last working day: `annualDays` a year, each full
 * month of the year credited, and the month of leaving credited by the
 * days worked in it (15 of 31); annual leave taken that year is
 * subtracted; never below nothing. Covers service of a full year or
 * more, and (below) service of six to twelve months by Article 29(1)(b);
 * six months or less is refused (`LEAVE_ACCRUAL_NOT_COVERED`), as are
 * carried days and adjustments, which the caller must know are absent
 * (see the API loader).
 */
export function unusedLeaveAtExit(i: UnusedLeaveInput): UnusedLeave {
  const last = parseIsoDate(i.lastWorkingDate, "lastWorkingDate");
  const joined = parseIsoDate(i.joiningDate, "joiningDate");
  const key = (d: { y: number; m: number; d: number }) =>
    d.y * 10000 + d.m * 100 + d.d;
  if (key(last) < key({ y: joined.y + 1, m: joined.m, d: joined.d })) {
    return firstYear(i, joined, last);
  }
  const fromMonth = joined.y < last.y ? 1 : joined.m + 1;
  const fullMonths = Math.max(0, last.m - fromMonth);
  const dim = daysInMonth(last.y, last.m);
  const den = BigInt(12 * dim);
  const accrued = BigInt(i.annualDays) * BigInt(fullMonths * dim + last.d);
  const num = accrued - BigInt(i.takenHalves) * BigInt(6 * dim);
  return { num: num < 0n ? 0n : num, den, fullMonths,
    daysInLastMonth: dim, workedInLastMonth: last.d,
    takenDays: i.takenHalves / 2, annualDays: i.annualDays,
    firstYear: false };
}

type Ymd = { y: number; m: number; d: number };

/**
 * Service of more than six months and less than a year: Article 29(1)(b),
 * "Two days for each month". The months run from the month after joining
 * to the month before leaving, the month of leaving by days worked (the
 * same reading as above); leave taken since joining is subtracted. Six
 * months or less is not covered here (the text starts after six months).
 */
function firstYear(i: UnusedLeaveInput, joined: Ymd, last: Ymd)
  : UnusedLeave {
  const six = joined.m + 6;
  const sixY = joined.y + (six > 12 ? 1 : 0);
  const sixM = ((six - 1) % 12) + 1;
  const sixD = Math.min(joined.d, daysInMonth(sixY, sixM));
  const over = last.y * 10000 + last.m * 100 + last.d >
    sixY * 10000 + sixM * 100 + sixD;
  if (!over) {
    throw new EngineError("LEAVE_ACCRUAL_NOT_COVERED",
      "unused leave at exit is derived for service of more than six " +
      "months (Article 29(1)(b)); enter the days", {
        joiningDate: i.joiningDate, lastWorkingDate: i.lastWorkingDate });
  }
  const perMonth = i.firstYearDaysPerMonth ?? 2;
  const fullMonths = Math.max(0,
    (last.y - joined.y) * 12 + last.m - joined.m - 1);
  const dim = daysInMonth(last.y, last.m);
  const annualDays = perMonth * 12;
  const accrued = BigInt(annualDays) * BigInt(fullMonths * dim + last.d);
  const num = accrued - BigInt(i.takenHalves) * BigInt(6 * dim);
  return { num: num < 0n ? 0n : num, den: BigInt(12 * dim), fullMonths,
    daysInLastMonth: dim, workedInLastMonth: last.d,
    takenDays: i.takenHalves / 2, annualDays, firstYear: true };
}

/** Days for display only, two decimals, half up. Never used to pay. */
export function leaveDaysShown(u: LeaveShare): number {
  const hundredths = (u.num * 200n + u.den) / (2n * u.den);
  return Number(hundredths) / 100;
}
