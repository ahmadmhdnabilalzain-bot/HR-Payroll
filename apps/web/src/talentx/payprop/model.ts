import { fils, mulDiv } from "@payroll/engine";

/**
 * Performance pay proposals (LEDGER 24dm, PER-024): the pure rules.
 * A rating band maps to a range of increment, in basis points (100
 * basis points is one percent), so every percent is a whole number and
 * every sum is bigint fils. The table is the company's own entry; the
 * defaults below are placeholders for the client to edit. Nothing here
 * states a market rate or a legal rule, and nothing changes a salary.
 */
export const RATINGS = [1, 2, 3, 4, 5] as const;
export const MAX_BP = 5000;

export interface Band {
  rating: number;
  minBp: number;
  maxBp: number;
  defaultBp: number;
}

/** Placeholders the client edits. */
export const DEFAULT_TABLE: readonly Band[] = [
  { rating: 1, minBp: 0, maxBp: 0, defaultBp: 0 },
  { rating: 2, minBp: 0, maxBp: 100, defaultBp: 0 },
  { rating: 3, minBp: 100, maxBp: 300, defaultBp: 200 },
  { rating: 4, minBp: 300, maxBp: 600, defaultBp: 400 },
  { rating: 5, minBp: 500, maxBp: 900, defaultBp: 700 },
];

const whole = (n: number): boolean => Number.isInteger(n);

/** Null when the table is usable, else the first reason (a key). */
export function whyBadTable(t: readonly Band[]): "count" | "range" |
  "order" | null {
  if (t.length !== RATINGS.length) return "count";
  for (const [i, b] of t.entries()) {
    if (b.rating !== RATINGS[i]) return "count";
    if (![b.minBp, b.maxBp, b.defaultBp].every(whole) || b.minBp < 0 ||
      b.maxBp > MAX_BP) return "range";
    if (b.minBp > b.defaultBp || b.defaultBp > b.maxBp) return "order";
  }
  return null;
}

export const bandOf = (t: readonly Band[], rating: number): Band | null =>
  t.find((b) => b.rating === rating) ?? null;

export const withinBand = (b: Band, bp: number): boolean =>
  whole(bp) && bp >= b.minBp && bp <= b.maxBp;

/** The increment on a basic, half up to the fils. */
export const incrementOf = (basic: bigint, bp: number): bigint =>
  mulDiv(fils(basic), BigInt(bp), 10000n, "HALF_UP");

export const newBasicOf = (basic: bigint, bp: number): bigint =>
  basic + incrementOf(basic, bp);

/** "4.00%" from basis points. */
export const percentText = (bp: number): string =>
  `${Math.floor(bp / 100)}.${String(bp % 100).padStart(2, "0")}%`;

/** Percent typed by a person ("4", "4.5", "4.25") to basis points. */
export function bpFromText(text: string): number | null {
  const m = /^(\d{1,2})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (m === null) return null;
  const bp = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0);
  return bp <= MAX_BP ? bp : null;
}

export interface Counted { key: string; seq: number; increment: bigint }

export interface BudgetLine extends Counted {
  /** Running total up to and including this proposal. */
  running: bigint;
  over: boolean;
}

/**
 * Proposals count against the pool in the order they were prepared:
 * the running total after each one, and whether it passes the pool.
 * A proposal that is over cannot be submitted until it is trimmed (or
 * an earlier one is) or the General manager raises the pool.
 */
export function budgetLines(items: readonly Counted[], pool: bigint)
  : BudgetLine[] {
  let run = 0n;
  return [...items].sort((a, b) => a.seq - b.seq).map((x) => {
    run += x.increment;
    return { ...x, running: run, over: run > pool };
  });
}

export const total = (items: readonly Counted[]): bigint =>
  items.reduce((n, x) => n + x.increment, 0n);

/** The starting pool before the General manager enters one: 3.5% of
 * the monthly basics of the people rated. A placeholder, labelled so. */
export const SEED_POOL_BP = 350;
export const seedPool = (basics: readonly bigint[]): bigint =>
  incrementOf(basics.reduce((n, x) => n + x, 0n), SEED_POOL_BP);

export type ProposalStatus = "open" | "draft" | "waiting" | "signed" |
  "declined" | "booked";
