import { EngineError } from "../errors";
import { checkBalanced, type SideLine } from "../ledger/journal";
import type { LedgerFils } from "../ledger/money";

/**
 * Recurring journals (LEDGER 24dm, FIN-024). A template says which
 * balanced lines are booked, how often, from which month and on which
 * day. Pure: the clock comes in as an argument, so a test can walk any
 * date. Every period is booked at most once, whatever the catch-up.
 *
 * A period is named by its first month, "YYYY-MM": a monthly period is
 * that month, a quarterly one that month and the two after it, a yearly
 * one twelve months from it. "Last day" is the last day of the period's
 * final month; a day number counts in the period's first month and is
 * clamped to that month's length (the 31st in February is the 28th, or
 * the 29th in a leap year).
 */
export const RECUR_FREQUENCIES = ["monthly", "quarterly", "yearly"] as const;
export type RecurFrequency = (typeof RECUR_FREQUENCIES)[number];

/** "last" is the last day of the period, or a day of the month 1-31. */
export type RecurDayRule = "last" | number;

export interface RecurLine extends SideLine {
  account: string;
  note: string;
}

export interface RecurTemplate {
  id: string;
  name: string;
  lines: readonly RecurLine[];
  memo: string;
  reason: string;
  frequency: RecurFrequency;
  /** "YYYY-MM" of the first period. */
  start: string;
  /** "YYYY-MM" of the last period that may run, or null for no end. */
  end: string | null;
  dayRule: RecurDayRule;
}

/** The journal a run asks the ledger for (the ledger's Draft shape). */
export interface RecurDraft {
  date: string;
  memo: string;
  reason: string;
  lines: { account: string; debit: LedgerFils; credit: LedgerFils;
    note: string }[];
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;
export const isRecurMonth = (m: string): boolean => MONTH.test(m);

const STEP: Record<RecurFrequency, number> = { monthly: 1, quarterly: 3,
  yearly: 12 };

const pad = (n: number): string => String(n).padStart(2, "0");

/** Days in a month: leap years follow the Gregorian rule. */
export function recurDaysIn(month: string): number {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  if (m === 2) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** A month moved on by `n` months (n may be negative). */
export function recurAddMonths(month: string, n: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7))
    - 1 + n;
  return `${Math.floor(total / 12)}-${pad(total % 12 + 1)}`;
}

/** The idempotency key of one run: it can be booked once. */
export const recurKey = (templateId: string, period: string): string =>
  `${templateId}:${period}`;

/** How the posting date of a period came about. */
export interface RecurDateWork {
  date: string;
  /** The month the day falls in. */
  month: string;
  /** The day the rule asked for, or null for "last". */
  asked: number | null;
  /** The day used (after clamping). */
  day: number;
  clamped: boolean;
}

export function recurDateWork(t: Pick<RecurTemplate, "frequency" |
  "dayRule">, period: string): RecurDateWork {
  const last = recurAddMonths(period, STEP[t.frequency] - 1);
  if (t.dayRule === "last") {
    const day = recurDaysIn(last);
    return { date: `${last}-${pad(day)}`, month: last, asked: null, day,
      clamped: false };
  }
  const len = recurDaysIn(period);
  const day = Math.min(t.dayRule, len);
  return { date: `${period}-${pad(day)}`, month: period,
    asked: t.dayRule, day, clamped: day !== t.dayRule };
}

/** The date the journal of a period carries. */
export const recurPostingDate = (t: Pick<RecurTemplate, "frequency" |
  "dayRule">, period: string): string => recurDateWork(t, period).date;

/** Every period the template covers up to a month, oldest first. */
export function recurPeriods(t: RecurTemplate, upToMonth: string): string[] {
  const out: string[] = [];
  if (!isRecurMonth(t.start)) return out;
  for (let p = t.start; p <= upToMonth && (t.end === null || p <= t.end);
    p = recurAddMonths(p, STEP[t.frequency])) out.push(p);
  return out;
}

/**
 * The periods due on `today` (ISO date) and not run before, oldest
 * first. A period is due once its posting date has come; catching up on
 * missed periods is allowed, and each key is returned only if it is not
 * in `ranBefore` (the periods already run).
 */
export function dueRuns(t: RecurTemplate, today: string,
  ranBefore: ReadonlySet<string>): string[] {
  return recurPeriods(t, today.slice(0, 7)).filter((p) =>
    recurPostingDate(t, p) <= today && !ranBefore.has(p));
}

/** The next period still to run, due or not, or null at the end. */
export function recurNextRun(t: RecurTemplate, today: string,
  ranBefore: ReadonlySet<string>): string | null {
  if (!isRecurMonth(t.start)) return null;
  const horizon = t.end ?? recurAddMonths(today.slice(0, 7), 24);
  const cap = horizon < recurAddMonths(today.slice(0, 7), 24)
    ? horizon : recurAddMonths(today.slice(0, 7), 24);
  return recurPeriods(t, cap).find((p) => !ranBefore.has(p)) ?? null;
}

/** The ledger draft for one period: dated, worded and balanced. */
export function draftFor(t: RecurTemplate, period: string): RecurDraft {
  return { date: recurPostingDate(t, period),
    memo: `${t.memo} (${period})`,
    reason: `${t.reason} Recurring journal "${t.name}" (${t.id}), ` +
      `period ${period}.`,
    lines: t.lines.map((l) => ({ account: l.account, debit: l.debit,
      credit: l.credit, note: l.note })) };
}

export type RecurProblem = "no-name" | "no-reason" | "no-memo" |
  "bad-frequency" | "bad-start" | "bad-end" | "end-before-start" |
  "bad-day" | "unbalanced";

/** What is wrong with a template, or null when it can be saved. */
export function recurProblem(t: RecurTemplate): RecurProblem | null {
  if (t.name.trim() === "") return "no-name";
  if (t.memo.trim() === "") return "no-memo";
  if (t.reason.trim().length < 3) return "no-reason";
  if (!(RECUR_FREQUENCIES as readonly string[]).includes(t.frequency)) {
    return "bad-frequency";
  }
  if (!isRecurMonth(t.start)) return "bad-start";
  if (t.end !== null) {
    if (!isRecurMonth(t.end)) return "bad-end";
    if (t.end < t.start) return "end-before-start";
  }
  if (t.dayRule !== "last" && (!Number.isInteger(t.dayRule) ||
    t.dayRule < 1 || t.dayRule > 31)) return "bad-day";
  try {
    checkBalanced(t.lines);
  } catch (e) {
    if (e instanceof EngineError) return "unbalanced";
    throw e;
  }
  return null;
}

/** The idempotency key of one reversal: a run is reversed at most once. */
export const recurReverseKey = (templateId: string, period: string): string =>
  `${templateId}:${period}:reverse`;

/**
 * The journal that reverses a run: every line swapped (debit for credit),
 * dated on `date` (the day it is reversed), worded with the period it
 * undoes. Balanced whenever the run was.
 */
export function reversalDraft(d: RecurDraft, date: string, period: string)
  : RecurDraft {
  return { date, memo: `Reversal: ${d.memo}`,
    reason: `${d.reason} Reverses the recurring run for ${period}.`,
    lines: d.lines.map((l) => ({ account: l.account, debit: l.credit,
      credit: l.debit, note: l.note })) };
}
