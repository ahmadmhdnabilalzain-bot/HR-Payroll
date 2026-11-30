import { addDays, addMonths } from "./dates";

export type RenewalStatus =
  | "not-due"
  | "reminder"
  | "due"
  | "overdue"
  | "closed";

/** Renewal due date (won + term months) and its reminder date. */
export function renewalDates(
  wonOn: string,
  termMonths: number,
  remindDaysBefore: number,
): { dueOn: string; remindOn: string } {
  const dueOn = addMonths(wonOn, termMonths);
  return { dueOn, remindOn: addDays(dueOn, -remindDaysBefore) };
}

/** Where a renewal stands today; ISO strings compare chronologically. */
export function renewalStatus(
  r: { dueOn: string; remindOn: string; state: string },
  today: string,
): RenewalStatus {
  if (r.state !== "open") return "closed";
  if (today > r.dueOn) return "overdue";
  if (today === r.dueOn) return "due";
  return today >= r.remindOn ? "reminder" : "not-due";
}
