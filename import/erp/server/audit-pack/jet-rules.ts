import { addDays, daysBetween, toDay } from "@/lib/dates";

/**
 * Journal-entry testing rules (ISA 240, the tests auditors run on the whole population of journals).
 * Pure functions on plain journal facts, so each rule is unit-tested on its own.
 */

export type JetEntry = {
  id: string;
  number: string;
  /** Entry (accounting) date. */
  date: Date;
  narration: string;
  /** Total debits, which equal total credits. */
  total: number;
  /** Typed in by a person (a voucher), as opposed to raised by a business document. */
  manual: boolean;
  createdById: string | null;
  createdByName: string | null;
  createdAt: Date;
  postedAt: Date | null;
};

/** UAE time is UTC+4 all year (no daylight saving). */
const UAE_OFFSET_HOURS = 4;

/** The calendar day in the UAE on which an instant fell. */
export function uaeDay(instant: Date): Date {
  return toDay(new Date(instant.getTime() + UAE_OFFSET_HOURS * 3_600_000));
}

/** When the entry reached the books: its posting time, or its creation time for entries posted at once. */
export function postingDay(entry: JetEntry): Date {
  return uaeDay(entry.postedAt ?? entry.createdAt);
}

/** Manual journals at or above the threshold. */
export function isLargeManual(entry: JetEntry, threshold: number): boolean {
  return entry.manual && entry.total >= threshold;
}

function lastDayOfMonth(day: Date): Date {
  return addDays(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1)), -1);
}

/**
 * Why an entry counts as posted after period end, or null: posted after the financial year end
 * while dated in the year, or posted more than `graceDays` after the end of its own month.
 */
export function postedAfterPeriodEnd(entry: JetEntry, yearEnd: Date, graceDays: number): string | null {
  const posted = postingDay(entry);
  if (entry.date <= yearEnd && posted > yearEnd) return "Posted after the year end";
  const monthEnd = lastDayOfMonth(toDay(entry.date));
  const late = daysBetween(monthEnd, posted);
  return late > graceDays ? `Posted ${late} days after its month ended` : null;
}

/** Day numbers (0 Sunday ... 6 Saturday) of the weekend patterns in use in the UAE. */
export const WEEKENDS: Record<string, { label: string; days: number[] }> = {
  "sat-sun": { label: "Saturday and Sunday", days: [6, 0] },
  "fri-sat": { label: "Friday and Saturday", days: [5, 6] },
  "fri-sun": { label: "Friday to Sunday", days: [5, 6, 0] },
  sun: { label: "Sunday only", days: [0] },
};

/** Why an entry was dated or posted on a rest day, or null. `holidays` holds "yyyy-mm-dd" days. */
export function restDayReason(entry: JetEntry, weekendDays: readonly number[], holidays: ReadonlyMap<string, string>) {
  const reasons: string[] = [];
  const describe = (day: Date, what: string) => {
    const holiday = holidays.get(day.toISOString().slice(0, 10));
    if (holiday) reasons.push(`${what} on ${holiday}`);
    else if (weekendDays.includes(day.getUTCDay())) reasons.push(`${what} on a weekend`);
  };
  describe(toDay(entry.date), "Dated");
  describe(postingDay(entry), "Posted");
  return reasons.length > 0 ? reasons.join("; ") : null;
}

/** Who prepared an entry, as one key; "Unknown" when the entry carries no user. */
export function preparerKey(entry: JetEntry): string {
  return entry.createdById ?? entry.createdByName ?? "Unknown";
}

/** Preparers with at most `maxEntries` manual journals in the population: users who rarely post. */
export function rarePreparers(entries: readonly JetEntry[], maxEntries: number): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries.filter((e) => e.manual)) {
    counts.set(preparerKey(entry), (counts.get(preparerKey(entry)) ?? 0) + 1);
  }
  return new Map([...counts].filter(([, count]) => count <= maxEntries));
}

/** A whole multiple of `multiple` dirhams with no fils, at least `minimum`: a typed, estimated figure. */
export function isRoundAmount(total: number, multiple: number, minimum: number): boolean {
  if (total < minimum || multiple <= 0) return false;
  const fils = Math.round(total * 100);
  return fils % Math.round(multiple * 100) === 0;
}

const GENERIC_NARRATIONS = new Set([
  "",
  "-",
  ".",
  "na",
  "n/a",
  "nil",
  "jv",
  "journal",
  "adjustment",
  "adj",
  "entry",
  "test",
]);
const MIN_NARRATION_LENGTH = 6;

/** A narration that does not say what the entry is for. */
export function lacksNarration(narration: string | null | undefined): boolean {
  const text = (narration ?? "").trim().toLowerCase();
  return GENERIC_NARRATIONS.has(text) || text.length < MIN_NARRATION_LENGTH;
}

/** Days by which the entry date precedes the day it was entered, when more than `days`; else null. */
export function backdatedBy(entry: JetEntry, days: number): number | null {
  const gap = daysBetween(toDay(entry.date), uaeDay(entry.createdAt));
  return gap > days ? gap : null;
}
