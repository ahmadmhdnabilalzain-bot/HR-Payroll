import { addDays, parseIsoDate } from "@payroll/engine";

/** 0 is Sunday, 6 is Saturday, for an ISO date (no clock involved). */
export function weekdayOf(iso: string): number {
  const d = parseIsoDate(iso);
  return new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDay();
}

export const isWeekend = (iso: string): boolean => {
  const w = weekdayOf(iso);
  return w === 0 || w === 6;
};

/**
 * The date `n` business days after `from` (Monday to Friday, official
 * holidays not applied: a convention, shown as such). Day zero is `from`.
 */
export function addBusinessDays(from: string, n: number): string {
  let day = from;
  let left = n;
  while (left > 0) {
    day = addDays(day, 1);
    if (!isWeekend(day)) left -= 1;
  }
  return day;
}

/** "27 Oct 2026" from an ISO date. */
export function dayText(iso: string): string {
  const d = parseIsoDate(iso);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec"][d.m - 1]!;
  return `${String(d.d)} ${m} ${String(d.y)}`;
}

/** Whole years between two ISO dates (tenure), two decimals. */
export function yearsBetween(from: string, to: string): number {
  const a = parseIsoDate(from);
  const b = parseIsoDate(to);
  const days = (Date.UTC(b.y, b.m - 1, b.d) -
    Date.UTC(a.y, a.m - 1, a.d)) / 86400000;
  return Math.round(days / 365.25 * 100) / 100;
}
