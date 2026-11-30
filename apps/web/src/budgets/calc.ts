import { isIncome, isPayAccount } from "./chart";
import {
  keyOf,
  MONTH_COUNT,
  splitKey,
  type Fils,
  type Row,
  type Settings,
} from "./model";

/**
 * The arithmetic of a budget, pure integers (fils).
 *
 * Sign convention, in words (shown on screen): variance is FAVOURABLE
 * when positive. For an expense it is budget minus actual (spent less
 * than planned); for income it is actual minus budget (earned more than
 * planned). A negative variance is ADVERSE. The percentage is the
 * variance over the budget, in whole basis points kept as an integer
 * (1,250 = 12.50 percent); it is empty when the budget is nil.
 */
export const ZERO_ROW: Row = Array.from({ length: MONTH_COUNT }, () => 0);

export const sumRow = (r: Row, from = 0, to = MONTH_COUNT - 1): Fils =>
  r.slice(from, to + 1).reduce((a, n) => a + n, 0);

/** A year total shared over twelve months: the rest goes to the first
 * months, so the twelve add back to exactly the total. */
export function splitEvenly(total: Fils): Row {
  const base = Math.floor(total / MONTH_COUNT);
  const rest = total - base * MONTH_COUNT;
  return Array.from({ length: MONTH_COUNT }, (_, i) =>
    base + (i < rest ? 1 : 0));
}

/** Variance, favourable positive (see the convention above). */
export const varianceKind = (income: boolean, budget: number,
  actual: number): number => income ? actual - budget : budget - actual;

export const varianceOf = (account: string, budget: number,
  actual: number): number => varianceKind(isIncome(account), budget,
  actual);

/** Variance over budget in basis points, truncated; null: no budget. */
export function bpsOf(variance: number, budget: Fils): number | null {
  if (budget === 0) return null;
  return Number((BigInt(variance) * 10000n) / BigInt(budget));
}

/** "none": the books hold no actual for the line yet (G5): no variance
 * is shown or counted, rather than a 100 per cent favourable one. */
export type Reading = "favourable" | "adverse" | "level" | "none";
export const readingOf = (variance: number): Reading =>
  variance > 0 ? "favourable" : variance < 0 ? "adverse" : "level";

/**
 * A line needs a reason when its variance is at least the minimum
 * amount AND is over the percentage (or there is no budget at all to
 * measure against). Favourable differences count as much as adverse.
 */
export function exceeds(variance: number, budget: Fils, s: Settings):
  boolean {
  if (Math.abs(variance) < s.minFils || variance === 0) return false;
  const bps = bpsOf(variance, budget);
  return bps === null || Math.abs(bps) > s.pct * 100;
}

/**
 * The full-year forecast of a line: the actual so far (January to the
 * as-at month) plus the budget for the months still to come.
 */
export const forecastOf = (budget: Row, actual: Row, month: number):
  Fils => sumRow(actual, 0, month) + sumRow(budget, month + 1);

/** Sum of every month of every cell, per cost centre. */
export function totalsByCc(cells: Record<string, Row>):
  Map<string, Fils> {
  const out = new Map<string, Fils>();
  for (const [k, r] of Object.entries(cells)) {
    const [cc] = splitKey(k);
    out.set(cc, (out.get(cc) ?? 0) + sumRow(r));
  }
  return out;
}

/** Sum of every month of every cell, per account. */
export function totalsByAccount(cells: Record<string, Row>):
  Map<string, Fils> {
  const out = new Map<string, Fils>();
  for (const [k, r] of Object.entries(cells)) {
    const [, a] = splitKey(k);
    out.set(a, (out.get(a) ?? 0) + sumRow(r));
  }
  return out;
}

/** The rows of one cost centre, by account code. */
export function rowsOfCc(cells: Record<string, Row>, cc: string):
  [string, Row][] {
  return Object.entries(cells).flatMap(([k, r]): [string, Row][] => {
    const [c, a] = splitKey(k);
    return c === cc ? [[a, r]] : [];
  }).sort(([a], [b]) => a.localeCompare(b));
}

/** Cells with one cost centre's rows replaced by `rows`. */
export function withCc(cells: Record<string, Row>, cc: string,
  rows: readonly (readonly [string, Row])[]): Record<string, Row> {
  const kept = Object.fromEntries(Object.entries(cells).filter(([k]) =>
    splitKey(k)[0] !== cc));
  for (const [a, r] of rows) kept[keyOf(cc, a)] = r;
  return kept;
}

/** The grand total of a budget. */
export const budgetTotal = (cells: Record<string, Row>): Fils =>
  Object.values(cells).reduce((a, r) => a + sumRow(r), 0);

/** Cells without the pay accounts, for a viewer without the
 * view-pay-cost permission: no total of theirs holds a pay figure. */
export const visibleCells = (cells: Record<string, Row>, payOk: boolean):
  Record<string, Row> => payOk ? cells : Object.fromEntries(
  Object.entries(cells).filter(([k]) => !isPayAccount(splitKey(k)[1])));
