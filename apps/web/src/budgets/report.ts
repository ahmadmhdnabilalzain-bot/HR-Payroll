import type { Settings, Reason, Row } from "./model";
import { keyOf, MONTH_COUNT, splitKey } from "./model";
import {
  bpsOf,
  exceeds,
  forecastOf,
  readingOf,
  sumRow,
  varianceKind,
  ZERO_ROW,
  type Reading,
} from "./calc";
import type { Actuals } from "./actuals";
import { isIncome, isPayAccount } from "./chart";
import { currentReason } from "./world";

/** One cost centre and account, twelve months of each. */
export interface Line {
  cc: string;
  account: string;
  income: boolean;
  budget: Row;
  actual: readonly number[];
  /** A pay account the viewer may not read: no figure is carried. */
  masked: boolean;
}

/** The figures of a line (or of a sum of lines of one kind). */
export interface Fig {
  budgetMtd: number; actualMtd: number; varMtd: number;
  budgetYtd: number; actualYtd: number; varYtd: number;
  budgetYear: number; forecast: number;
  /** Variance over budget, basis points; null: no budget. */
  bpsYtd: number | null; bpsMtd: number | null;
  reading: Reading;
}

/** Figures from twelve-month rows, to the as-at month (0 to 11). */
export function figOf(income: boolean, budget: Row,
  actual: readonly number[], month: number): Fig {
  const budgetMtd = budget[month] ?? 0;
  const actualMtd = actual[month] ?? 0;
  const budgetYtd = sumRow(budget, 0, month);
  const actualYtd = actual.slice(0, month + 1).reduce((a, n) => a + n, 0);
  const varMtd = varianceKind(income, budgetMtd, actualMtd);
  const varYtd = varianceKind(income, budgetYtd, actualYtd);
  return { budgetMtd, actualMtd, varMtd, budgetYtd, actualYtd, varYtd,
    budgetYear: sumRow(budget),
    forecast: forecastOf(budget, actual as Row, month),
    bpsYtd: bpsOf(varYtd, budgetYtd), bpsMtd: bpsOf(varMtd, budgetMtd),
    reading: actualYtd === 0 && budgetYtd !== 0 ? "none"
      : readingOf(varYtd) };
}

/** Lines of a budget and its actuals; pay accounts are carried empty
 * for a viewer without the view-pay-cost permission. */
export function linesOf(cells: Record<string, Row>, act: Actuals,
  payOk: boolean): Line[] {
  const keys = new Set([...Object.keys(cells), ...act.keys()]);
  return [...keys].sort().map((k): Line => {
    const [cc, account] = splitKey(k);
    const masked = isPayAccount(account) && !payOk;
    return { cc, account, income: isIncome(account), masked,
      budget: masked ? ZERO_ROW : cells[k] ?? ZERO_ROW,
      actual: masked ? ZERO_ROW : act.get(k) ??
        Array.from({ length: MONTH_COUNT }, () => 0) };
  });
}

/** Sum of the rows of some lines (all of one kind). */
export function sumLines(ls: readonly Line[]): { budget: Row;
  actual: number[] } {
  const budget = Array.from({ length: MONTH_COUNT }, () => 0);
  const actual = Array.from({ length: MONTH_COUNT }, () => 0);
  for (const l of ls) {
    for (let i = 0; i < MONTH_COUNT; i++) {
      budget[i] = (budget[i] ?? 0) + (l.budget[i] ?? 0);
      actual[i] = (actual[i] ?? 0) + (l.actual[i] ?? 0);
    }
  }
  return { budget, actual };
}

export const figOfLines = (ls: readonly Line[], income: boolean,
  month: number): Fig => {
  const r = sumLines(ls);
  return figOf(income, r.budget, r.actual, month);
};

/**
 * A line needs a reason when something was posted to it this year to
 * date and its month-to-date or year-to-date variance is over the
 * company's threshold (settings). A line with a budget and nothing
 * posted yet is not asked for one.
 */
export function needsReason(l: Line, month: number, s: Settings): boolean {
  if (l.masked) return false;
  if (!l.actual.slice(0, month + 1).some((n) => n !== 0)) return false;
  const f = figOf(l.income, l.budget, l.actual, month);
  return exceeds(f.varMtd, f.budgetMtd, s) ||
    exceeds(f.varYtd, f.budgetYtd, s);
}

/** The lines that need a reason and have none for this month. */
export function missingOf(ls: readonly Line[], year: number, month: number,
  s: Settings, reasons: readonly Reason[]): Line[] {
  const period = `${year}-${String(month + 1).padStart(2, "0")}`;
  return ls.filter((l) => needsReason(l, month, s) &&
    currentReason(reasons, year, l.cc, l.account, period) === undefined);
}

export const lineKey = (l: Line): string => keyOf(l.cc, l.account);

/** "-12.5%" from basis points; "" when there is no budget. */
export const pctText = (bps: number | null): string => {
  if (bps === null) return "";
  const a = Math.abs(bps);
  const t = `${Math.trunc(a / 100)}.${String(Math.trunc((a % 100) / 10))}%`;
  return `${bps < 0 ? "−" : ""}${t}`;
};
