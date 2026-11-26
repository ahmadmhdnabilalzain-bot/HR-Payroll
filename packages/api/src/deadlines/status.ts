import type { DeadlineStatus } from "@payroll/contract";

/** Product default, not law: "due soon" this many days before. */
export const DUE_SOON_DAYS = 7;

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Pure. Done on or before the due date: done; after: done-late. Not
 * done and today on or after the alert date (or after the due date
 * when there is none): overdue. Within DUE_SOON_DAYS before (the due
 * date itself included): due-soon. Else upcoming.
 */
export function deadlineStatus(today: string, dueDate: string,
  alertFrom: string | null, doneOn: string | null): DeadlineStatus {
  if (doneOn !== null) return doneOn <= dueDate ? "done" : "done-late";
  const late = alertFrom === null ? today > dueDate : today >= alertFrom;
  if (late) return "overdue";
  if (today >= addDays(dueDate, -DUE_SOON_DAYS)) return "due-soon";
  return "upcoming";
}

/** Whole days from `a` to `b` (b minus a). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}
