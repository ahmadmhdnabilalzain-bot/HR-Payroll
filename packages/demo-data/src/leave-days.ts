import {
  addDays,
  countLeaveHalves,
  daysBetween,
} from "@payroll/engine";
import { isWorkingDay } from "./calendar";
import { isHoliday } from "./wpd-templates";

/** Days a leave request counts, as the engine's rule gives them. */
export interface DayCount {
  /** Whole half-days, from the engine's countLeaveHalves. */
  halves: number;
  /** Weekend days inside the span, not counted. */
  weekendDays: number;
  /** Sample public holidays on working days, not counted. */
  holidayDays: number;
}

/**
 * The engine's working-day count: the weekend is Sat and Sun, and the
 * sample public holidays (Setup, Public holidays) are skipped too.
 */
export function countDays(startDate: string, endDate: string): DayCount {
  if (endDate < startDate) {
    return { halves: 0, weekendDays: 0, holidayDays: 0 };
  }
  const restDates = new Set<string>();
  const holidayDates = new Set<string>();
  const n = daysBetween(startDate, endDate) + 1;
  for (let i = 0; i < n; i++) {
    const d = addDays(startDate, i);
    if (!isWorkingDay(d)) restDates.add(d);
    else if (isHoliday(d)) holidayDates.add(d);
  }
  const r = countLeaveHalves({ start: startDate, end: endDate,
    startPart: "full", endPart: "full" }, "working",
  { restDates, holidayDates });
  const why = (w: string): number => r.skipped.filter((x) => x.why === w)
    .length;
  return { halves: r.halves, weekendDays: why("rest-day"),
    holidayDays: why("holiday") };
}
