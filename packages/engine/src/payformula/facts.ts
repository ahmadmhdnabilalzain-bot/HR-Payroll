import { addDays, daysBetween, daysInMonth, formatIsoDate } from "../dates";
import type { AttendanceDay, MonthFacts } from "./types";

export interface Employment {
  joinDate: string;
  terminationDate: string | null;
}

export interface MonthExtras {
  unpaidLeaveDays: number;
  attendance: AttendanceDay[];
  yearsOfService?: number;
}

/**
 * The month's facts for one employee: the employed part of the month
 * (joining and leaving cut it), counted in calendar days. Pure.
 */
export function monthFacts(employment: Employment,
  at: { year: number; month: number }, extras: MonthExtras): MonthFacts {
  const total = daysInMonth(at.year, at.month);
  const first = formatIsoDate({ y: at.year, m: at.month, d: 1 });
  const last = formatIsoDate({ y: at.year, m: at.month, d: total });
  const from = employment.joinDate > first ? employment.joinDate : first;
  const end = employment.terminationDate;
  const to = end !== null && end < last ? end : last;
  const employed = to < from ? 0 : daysBetween(from, to) + 1;
  return { year: at.year, month: at.month, from,
    to: to < from ? addDays(from, -1) : to, daysInMonth: total,
    daysEmployed: employed, unpaidLeaveDays: extras.unpaidLeaveDays,
    yearsOfService: extras.yearsOfService ?? 0,
    attendance: extras.attendance };
}
