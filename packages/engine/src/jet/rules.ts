import {
  daysBetween,
  daysInMonth,
  fromDayNumber,
  toDayNumber,
} from "../dates";
import type { JetEntry } from "./types";

/**
 * Journal-entry tests as pure functions on plain journal facts, so each
 * rule is tested on its own. They select entries for a person to look
 * at; a selected entry is not a finding of error.
 */

/** The company's calendar day an ISO UTC instant fell on. */
export function localDay(instant: string, offsetHours: number): string {
  const day = toDayNumber(instant.slice(0, 10));
  const hour = Number(instant.slice(11, 13));
  return fromDayNumber(day + Math.floor((hour + offsetHours) / 24));
}

/** 0 Sunday ... 6 Saturday. */
export function weekdayOf(day: string): number {
  return (((toDayNumber(day) + 4) % 7) + 7) % 7;
}

/** Manual journals at or above the threshold. */
export function isLargeManual(e: JetEntry, threshold: bigint): boolean {
  return e.manual && e.total >= threshold;
}

function monthEnd(day: string): string {
  const y = Number(day.slice(0, 4));
  const m = Number(day.slice(5, 7));
  return `${day.slice(0, 8)}${String(daysInMonth(y, m))}`;
}

export type LatePosting =
  | { code: "POSTED_AFTER_YEAR_END" }
  | { code: "POSTED_LATE_AFTER_MONTH"; days: number };

/**
 * Posted after the year end while dated in the year, or more than
 * `graceDays` after the end of its own month; else null.
 */
export function postedAfterPeriodEnd(e: JetEntry, yearEnd: string,
  graceDays: number): LatePosting | null {
  if (e.entryDate <= yearEnd && e.postingDate > yearEnd) {
    return { code: "POSTED_AFTER_YEAR_END" };
  }
  const late = daysBetween(monthEnd(e.entryDate), e.postingDate);
  return late > graceDays
    ? { code: "POSTED_LATE_AFTER_MONTH", days: late } : null;
}

export interface RestDayReason {
  code: "DATED_ON_HOLIDAY" | "DATED_ON_WEEKEND" | "POSTED_ON_HOLIDAY" |
    "POSTED_ON_WEEKEND";
  name?: string;
}

/** Why an entry was dated or posted on a rest day (holiday first). */
export function restDayReasons(e: JetEntry, weekendDays: readonly number[],
  holidays: Readonly<Record<string, string>>): RestDayReason[] {
  const out: RestDayReason[] = [];
  const check = (day: string, what: "DATED" | "POSTED") => {
    const name = Object.hasOwn(holidays, day) ? holidays[day] : undefined;
    if (name !== undefined) {
      out.push({ code: `${what}_ON_HOLIDAY`, name });
    } else if (weekendDays.includes(weekdayOf(day))) {
      out.push({ code: `${what}_ON_WEEKEND` });
    }
  };
  check(e.entryDate, "DATED");
  check(e.postingDate, "POSTED");
  return out;
}

/** Who prepared an entry, as one key. */
export const preparerKey = (e: JetEntry): string => e.preparedBy ?? e.createdBy;

/** Preparers with at most `max` manual journals in the population. */
export function rarePreparers(entries: readonly JetEntry[], max: number)
  : Map<string, number> {
  const counts = new Map<string, number>();
  for (const e of entries.filter((x) => x.manual)) {
    counts.set(preparerKey(e), (counts.get(preparerKey(e)) ?? 0) + 1);
  }
  return new Map([...counts].filter(([, n]) => n <= max));
}

/** A whole multiple of `multiple` of at least `minimum`: an estimate. */
export function isRoundAmount(total: bigint, multiple: bigint,
  minimum: bigint): boolean {
  if (total < minimum || multiple <= 0n) return false;
  return total % multiple === 0n;
}

/** A narration that does not say what the entry is for. */
export function lacksNarration(memo: string | null | undefined,
  generic: readonly string[], minLength: number): boolean {
  const text = (memo ?? "").trim().toLowerCase();
  return generic.includes(text) || text.length < minLength;
}

/** Days the entry date precedes the day it was entered, if over `days`. */
export function backdatedBy(e: JetEntry, days: number, offsetHours: number)
  : number | null {
  const gap = daysBetween(e.entryDate, localDay(e.createdAt, offsetHours));
  return gap > days ? gap : null;
}
