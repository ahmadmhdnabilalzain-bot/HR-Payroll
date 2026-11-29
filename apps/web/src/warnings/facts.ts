import { daysBetween } from "@payroll/engine";
import type { TimeData } from "../demo/data/time-types";
import { datesOf, isWorkingDay } from "../absence/rules";
import type { AbsenceRecord } from "../absence/state";
import type { RuleKind, WarnSettings } from "./state";

/**
 * What the attendance data says about one person, as dated facts. Pure:
 * it reads the Time data (a lazy chunk, so it may be null) and the
 * absence records HR made, and returns the dates a rule counts.
 *
 *  - late: a clock-in after the grace period (the Time sheet's own
 *    list; the grace is the client's attendance tolerance).
 *  - absence: a working day marked unpaid in the Time data, or an
 *    "unauthorised" absence HR recorded, unless a record of another
 *    kind (sick, annual...) explains the day (24bj item 8).
 *  - short: a worked day under the standard day (24bl). The flag is
 *    not guessed into pay: here it only counts towards a suggestion.
 *    A day's justification is not stored anywhere yet, so none is
 *    excluded here.
 */
export interface DayFact { date: string; minutes: number }

export type Facts = Record<RuleKind, DayFact[]>;

type Rec = Pick<AbsenceRecord, "employeeId" | "kind" | "startDate" |
  "endDate" | "voided">;

const covers = (r: Rec, date: string): boolean =>
  r.startDate <= date && date <= r.endDate;

export function factsOf(time: TimeData | null, records: readonly Rec[],
  employeeId: string, set: Pick<WarnSettings, "standardMinutes">): Facts {
  const mine = records.filter((r) => !r.voided &&
    r.employeeId === employeeId);
  const explained = (date: string): boolean => mine.some((r) =>
    r.kind !== "unauthorised" && covers(r, date));
  const days = time === null ? [] : time.days.filter((x) =>
    x.employeeId === employeeId);
  const late = (time?.sheets.find((x) => x.employeeId === employeeId)
    ?.late ?? []).map((l) => ({ date: l.date, minutes: l.minutes }));
  const absent = new Map<string, DayFact>();
  for (const x of days) {
    if (x.state === "absent-unpaid" && !explained(x.date)) {
      absent.set(x.date, { date: x.date, minutes: 0 });
    }
  }
  for (const r of mine) {
    if (r.kind !== "unauthorised") continue;
    for (const date of datesOf(r.startDate, r.endDate)) {
      if (isWorkingDay(date)) absent.set(date, { date, minutes: 0 });
    }
  }
  const short = days.filter((x) => x.state === "present" &&
    x.clockOut !== null && x.workedMinutes > 0 &&
    x.workedMinutes < set.standardMinutes)
    .map((x) => ({ date: x.date, minutes: x.workedMinutes }));
  const byDate = (a: DayFact, b: DayFact): number =>
    a.date.localeCompare(b.date);
  return { late: late.sort(byDate), absence: [...absent.values()]
    .sort(byDate), short: short.sort(byDate) };
}

/** The facts inside the window that ends on `today` (inclusive). */
export const inWindow = (facts: readonly DayFact[], today: string,
  windowDays: number): DayFact[] => facts.filter((f) => f.date <= today &&
  daysBetween(f.date, today) < windowDays);
