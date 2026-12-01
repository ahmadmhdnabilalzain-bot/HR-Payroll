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
import { actualsOf, type Actuals } from "./actuals";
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
  /** The first month (0 to 11) the books hold an actual for: budget to
   * date counts from it. Null: no actual yet ("none"). */
  from: number | null;
  /** The budget each month counts in budget to date (zero before
   * `from`, and everywhere when there is no actual). */
  budgetIn: Row;
}

/** The first month, up to the as-at month, with an actual; else null. */
export function firstActual(actual: readonly number[], month: number)
  : number | null {
  for (let i = 0; i <= month; i += 1) if ((actual[i] ?? 0) !== 0) return i;
  return null;
}

/**
 * Figures from twelve-month rows, to the as-at month (0 to 11). Budget
 * to date counts from the first month the books hold an actual for the
 * line (the books start mid-year: before that month there is nothing
 * to compare). With no actual yet the line reads "none": no variance,
 * no percentage, and its forecast is its budget. The forecast is the
 * budget before the books, the actual since, and the budget to come.
 */
export function figOf(income: boolean, budget: Row,
  actual: readonly number[], month: number): Fig {
  const from = firstActual(actual, month);
  const budgetYear = sumRow(budget);
  if (from === null) {
    return { budgetMtd: budget[month] ?? 0, actualMtd: 0, varMtd: 0,
      budgetYtd: sumRow(budget, 0, month), actualYtd: 0, varYtd: 0,
      budgetYear, forecast: budgetYear, bpsYtd: null, bpsMtd: null,
      reading: "none", from: null, budgetIn: ZERO_ROW };
  }
  const budgetIn = budget.map((n, i) => i >= from ? n : 0);
  const budgetMtd = budget[month] ?? 0;
  const actualMtd = actual[month] ?? 0;
  const budgetYtd = sumRow(budget, from, month);
  const actualYtd = actual.slice(0, month + 1).reduce((a, n) => a + n, 0);
  const varMtd = varianceKind(income, budgetMtd, actualMtd);
  const varYtd = varianceKind(income, budgetYtd, actualYtd);
  return { budgetMtd, actualMtd, varMtd, budgetYtd, actualYtd, varYtd,
    budgetYear,
    forecast: (from > 0 ? sumRow(budget, 0, from - 1) : 0) +
      forecastOf(budget, actual as Row, month),
    bpsYtd: bpsOf(varYtd, budgetYtd), bpsMtd: bpsOf(varMtd, budgetMtd),
    reading: readingOf(varYtd), from, budgetIn };
}

/**
 * The figures of several lines of one kind, each with its own window:
 * only the lines with an actual count in the budget, actual and variance
 * to date (and this month); every line counts in the year's budget and
 * the forecast. None with an actual: the sum reads "none".
 */
export function figOfMany(ls: readonly Pick<Line, "budget" | "actual">[],
  income: boolean, month: number): Fig {
  const figs = ls.map((l) => figOf(income, l.budget, l.actual, month));
  const sum = (k: "budgetMtd" | "actualMtd" | "varMtd" | "budgetYtd" |
    "actualYtd" | "varYtd" | "budgetYear" | "forecast", fs = figs) =>
    fs.reduce((a, f) => a + f[k], 0);
  const live = figs.filter((f) => f.from !== null);
  const budgetIn = Array.from({ length: MONTH_COUNT }, (_, i) =>
    live.reduce((a, f) => a + (f.budgetIn[i] ?? 0), 0));
  if (live.length === 0) {
    return { budgetMtd: sum("budgetMtd"), actualMtd: 0, varMtd: 0,
      budgetYtd: sum("budgetYtd"), actualYtd: 0, varYtd: 0,
      budgetYear: sum("budgetYear"), forecast: sum("forecast"),
      bpsYtd: null, bpsMtd: null, reading: "none", from: null, budgetIn };
  }
  const varYtd = sum("varYtd", live);
  const varMtd = sum("varMtd", live);
  const budgetYtd = sum("budgetYtd", live);
  const budgetMtd = sum("budgetMtd", live);
  return { budgetMtd, actualMtd: sum("actualMtd", live), varMtd,
    budgetYtd, actualYtd: sum("actualYtd", live), varYtd,
    budgetYear: sum("budgetYear"), forecast: sum("forecast"),
    bpsYtd: bpsOf(varYtd, budgetYtd), bpsMtd: bpsOf(varMtd, budgetMtd),
    reading: readingOf(varYtd),
    from: Math.min(...live.map((f) => f.from ?? MONTH_COUNT)), budgetIn };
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
  month: number): Fig => figOfMany(ls, income, month);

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

/**
 * The lines a reason is asked for, as "cost centre|account": over the
 * threshold on what was posted in the demo. The sample company's seeded
 * history (the demo opening journals, G2) is shown in the variance but
 * asks for no reason, so opening the page adds no To-do to the untouched
 * story. Pure: the page and the tests read the same rule.
 */
export function askedLines(cells: Record<string, Row>,
  journals: readonly (Parameters<typeof actualsOf>[0][number] &
    { source: string })[], year: number, centres: ReadonlySet<string>,
  payOk: boolean): Line[] {
  return linesOf(cells, actualsOf(journals.filter((j) =>
    j.source !== "opening"), year, centres), payOk);
}

export const neededKeys = (asked: readonly Line[], month: number,
  s: Settings): string[] => asked.filter((l) => needsReason(l, month, s))
  .map(lineKey);
