import {
  CAT_IDS,
  catOf,
  DEPRECIATION,
  type Asset,
  type CatId,
  type Fils,
  type RunLine,
} from "./model";
import { monthEnd } from "./months";
import { depForMonth } from "./schedule";

/** One month's depreciation, worked out from the register. */
export interface RunPlan {
  month: string;
  lines: RunLine[];
  byCategory: { category: CatId; amount: Fils }[];
  total: Fils;
}

/**
 * The engine-style pure function behind "Run <month>": for each asset
 * that is charged in the month (acquired by it, within its life, not
 * disposed in an earlier month) one line with that asset's monthly
 * amount, then the sums by category. Nothing else reads the register.
 */
export function buildRun(assets: readonly Asset[], month: string): RunPlan {
  const lines: RunLine[] = [];
  for (const a of assets) {
    const amount = depForMonth(a, month);
    if (amount > 0) lines.push({ assetId: a.id, category: a.category,
      amount });
  }
  const byCategory = CAT_IDS.map((category) => ({ category,
    amount: lines.filter((l) => l.category === category)
      .reduce((n, l) => n + l.amount, 0) }))
    .filter((c) => c.amount > 0);
  return { month, lines, byCategory,
    total: lines.reduce((n, l) => n + l.amount, 0) };
}

export interface JLineIn {
  account: string;
  debit: bigint;
  credit: bigint;
}

/** The journal of a run: Dr Depreciation, Cr each category's
 * accumulated depreciation. Balanced by construction. */
export function runJournal(lines: readonly RunLine[]): JLineIn[] {
  const by = CAT_IDS.map((c) => ({ c, n: lines.filter((l) =>
    l.category === c).reduce((x, l) => x + l.amount, 0) }))
    .filter((x) => x.n > 0);
  const total = by.reduce((n, x) => n + x.n, 0);
  return [{ account: DEPRECIATION, debit: BigInt(total), credit: 0n },
    ...by.map((x) => ({ account: catOf(x.c).acc, debit: 0n,
      credit: BigInt(x.n) }))];
}

/** The journal's date: the month's end, or today if that is sooner. */
export const runDate = (month: string, today: string): string => {
  const end = monthEnd(month);
  return end < today ? end : today;
};
