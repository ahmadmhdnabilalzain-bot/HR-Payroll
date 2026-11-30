import { addDays, isIso, weekDates } from "./dates";

/**
 * The arithmetic of temp-worker staffing, in whole minutes and whole
 * fils (1/100 of a dirham). Nothing here reads a clock or a screen.
 *
 * - A day is a start, an end and a break, all on one clock face. An end
 *   before the start is a shift past midnight; an end equal to the
 *   start is a day of 0 hours (the manager says the person did not
 *   work it, and the line stays on the sheet).
 * - An hourly rate times the minutes, divided by 60, rounded half up to
 *   a fil, is one line of an invoice check.
 */
export interface DayEntry {
  date: string;
  /** "HH:MM", 24-hour. */
  start: string;
  end: string;
  /** Unpaid break, in minutes, inside the span. */
  breakMin: number;
}

const DAY = 1440;

/** "07:30" to minutes after midnight; null for anything else. */
export function parseClock(text: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(text);
  if (m === null) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h > 23 || min > 59 ? null : h * 60 + min;
}

/** True when the end falls on the next day (end before start). */
export function isOvernight(start: string, end: string): boolean {
  const a = parseClock(start);
  const b = parseClock(end);
  return a !== null && b !== null && b < a;
}

/** Minutes from start to end across midnight when needed; null when a
 * time is not a time. Equal times are 0, never 24 hours. */
export function spanMinutes(start: string, end: string): number | null {
  const a = parseClock(start);
  const b = parseClock(end);
  if (a === null || b === null) return null;
  return b >= a ? b - a : b + DAY - a;
}

/** Paid minutes of one day: the span less the break; null when a time
 * or the break is not valid (a break longer than the span). */
export function workedMinutes(e: Pick<DayEntry, "start" | "end" |
  "breakMin">): number | null {
  const span = spanMinutes(e.start, e.end);
  if (span === null) return null;
  if (!Number.isInteger(e.breakMin) || e.breakMin < 0) return null;
  return e.breakMin > span ? null : span - e.breakMin;
}

export type DaysProblem = "none" | "bad-date" | "outside-week" |
  "duplicate" | "bad-time" | "bad-break";

/** What is wrong with the days of a week's sheet, or "none". At least
 * one day is needed; every date lies in the week and appears once. */
export function daysProblem(weekStart: string,
  days: readonly DayEntry[]): DaysProblem | "empty" {
  if (days.length === 0) return "empty";
  const week = new Set(weekDates(weekStart));
  const seen = new Set<string>();
  for (const d of days) {
    if (!isIso(d.date)) return "bad-date";
    if (!week.has(d.date)) return "outside-week";
    if (seen.has(d.date)) return "duplicate";
    seen.add(d.date);
    if (spanMinutes(d.start, d.end) === null) return "bad-time";
    if (workedMinutes(d) === null) return "bad-break";
  }
  return "none";
}

export const sheetMinutes = (days: readonly DayEntry[]): number =>
  days.reduce((n, d) => n + (workedMinutes(d) ?? 0), 0);

/** "7:30" for 450 minutes. */
export const hoursText = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Minutes at an hourly rate, in fils, rounded half up to a fil:
 * floor((2 * rate * minutes + 60) / 120). Exact for whole numbers.
 */
export function lineFils(minutes: number, rateFils: number): number {
  if (minutes <= 0 || rateFils <= 0) return 0;
  return Math.floor((2 * rateFils * minutes + 60) / 120);
}

/** One signed sheet as a line of the working. */
export interface SheetLine {
  sheetId: string;
  ref: string;
  workerId: string;
  weekStart: string;
  minutes: number;
  rateFils: number;
  fils: number;
}

export interface InvoiceWorking {
  lines: SheetLine[];
  minutes: number;
  /** Hours signed off times the agreed rates. */
  expected: number;
  /** The agency's own total, null until it is written down. */
  invoice: number | null;
  /** Invoice less expected: above 0 the agency asks for more. */
  diff: number | null;
  /** Sheets of the period still waiting for a sign-off. */
  waiting: number;
  /** Sheets of the period declined and not entered again. */
  declined: number;
}

export function invoiceWorking(lines: readonly SheetLine[],
  invoice: number | null, waiting: number, declined: number)
  : InvoiceWorking {
  const sorted = [...lines].sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart) ||
    a.ref.localeCompare(b.ref));
  const expected = sorted.reduce((n, l) => n + l.fils, 0);
  return { lines: sorted,
    minutes: sorted.reduce((n, l) => n + l.minutes, 0), expected, invoice,
    diff: invoice === null ? null : invoice - expected, waiting, declined };
}

/** The last day of a period of whole weeks that ends with `toWeek`. */
export const periodEnd = (toWeek: string): string => addDays(toWeek, 6);
