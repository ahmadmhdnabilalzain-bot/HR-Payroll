/**
 * Budgets in the demo: a numbered budget version for a financial year,
 * a grid of cost centre x account x 12 months in fils, signed off by a
 * second person, and the reasons people give for a variance. Plain data
 * and pure functions, so the rules are tested without a screen.
 *
 * Money is whole fils in a safe integer, never a float. A budget posts
 * NOTHING to the ledger: the ledger is only read, to work out the
 * actuals (actuals.ts).
 */
export type Fils = number;

/** The most a single amount may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

/** Twelve months of one line, January first. */
export type Row = readonly Fils[];

export const isRow = (r: unknown): r is Row => Array.isArray(r) &&
  r.length === 12 && r.every(isFils);

/** Kept in the state: a budget is superseded by a later one, which is
 * worked out (world.ts), so taking a decision back needs no second edit. */
export type StoredState = "draft" | "waiting" | "signed-off" | "declined";
export type BudgetState = StoredState | "superseded";

export interface Budget {
  id: string;
  year: number;
  /** 1, 2, 3 ... within the year. */
  version: number;
  state: StoredState;
  /** "<cost centre>|<account>" to twelve months. */
  cells: Record<string, Row>;
  by: string;
  on: string;
  submittedBy: string | null;
  decidedBy: string | null;
  decidedOn: string | null;
  decideReason: string;
}

export type ReasonState = "given" | "waiting" | "declined";

/** One reason for a variance. A newer one is added; none is overwritten. */
export interface Reason {
  id: string;
  year: number;
  cc: string;
  account: string;
  /** The month the reason is for, "YYYY-MM" (the as-at month). */
  period: string;
  text: string;
  by: string;
  on: string;
  state: ReasonState;
  decidedBy: string | null;
  decidedOn: string | null;
  /** Why it was declined; "" when given or not yet decided. */
  declineReason: string;
}

export interface Settings {
  /** Whole percent a line may differ before it needs a reason. */
  pct: number;
  /** The least difference, in fils, that ever needs a reason. */
  minFils: Fils;
  /** True: a second person signs a reason off before it counts. */
  reasonSignOff: boolean;
}

export const DEFAULT_SETTINGS: Settings = { pct: 10, minFils: 100_000,
  reasonSignOff: false };

export interface BudgetsSlice {
  budgets: BudgetsState;
}

export interface BudgetsState {
  budgets: Budget[];
  reasons: Reason[];
  settings: Settings;
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { budget: number; reason: number };
}

export const BUDGETS_INITIAL: BudgetsState = {
  budgets: [], reasons: [], settings: DEFAULT_SETTINGS,
  next: { budget: 1, reason: 1 },
};

export const MONTH_COUNT = 12;
export const keyOf = (cc: string, account: string): string =>
  `${cc}|${account}`;
export const splitKey = (k: string): [string, string] => {
  const i = k.lastIndexOf("|");
  return [k.slice(0, i), k.slice(i + 1)];
};
