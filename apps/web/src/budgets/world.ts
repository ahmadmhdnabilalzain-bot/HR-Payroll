import type {
  Budget,
  BudgetState,
  BudgetsState,
  Reason,
} from "./model";
import { SEED_BUDGETS } from "./seed";

/** A budget with its state as it reads now: a signed-off budget with a
 * later signed-off version of the same year is "superseded". */
export interface BudgetView extends Omit<Budget, "state"> {
  state: BudgetState;
  /** Held in the state (a seed is not): who may take it back or edit. */
  seeded: boolean;
}

/** The seeded budget and the ones made in the demo, as one list. */
export function world(p: BudgetsState): BudgetView[] {
  const all = [...SEED_BUDGETS.map((b) => ({ b, seeded: true })),
    ...p.budgets.map((b) => ({ b, seeded: false }))];
  const top = new Map<number, number>();
  for (const { b } of all) {
    if (b.state === "signed-off") {
      top.set(b.year, Math.max(top.get(b.year) ?? 0, b.version));
    }
  }
  return all.map(({ b, seeded }): BudgetView => ({ ...b, seeded,
    state: b.state === "signed-off" && b.version < (top.get(b.year) ?? 0)
      ? "superseded" : b.state }))
    .sort((x, y) => y.year - x.year || y.version - x.version);
}

export const budgetOf = (w: readonly BudgetView[], id: string):
  BudgetView | undefined => w.find((b) => b.id === id);

/** The budget in force for a year: its latest signed-off version. */
export const inForce = (w: readonly BudgetView[], year: number):
  BudgetView | undefined =>
  w.find((b) => b.year === year && b.state === "signed-off");

/** A draft or a budget waiting for sign-off: only one per year. */
export const openOf = (w: readonly BudgetView[], year: number):
  BudgetView | undefined => w.find((b) => b.year === year &&
    (b.state === "draft" || b.state === "waiting"));

export const nextVersion = (w: readonly BudgetView[], year: number):
  number => w.filter((b) => b.year === year)
  .reduce((n, b) => Math.max(n, b.version), 0) + 1;

/** The reasons of one line in a month, newest first. */
export const reasonsOf = (rs: readonly Reason[], year: number, cc: string,
  account: string): Reason[] => rs.filter((r) => r.year === year &&
  r.cc === cc && r.account === account)
  .sort((a, b) => Number(b.id.slice(4)) - Number(a.id.slice(4)));

/**
 * The reason that counts for a line in a month: the newest one that is
 * "given" (when a second person must sign off, only after they did; a
 * declined one never counts). Older ones stay in the history.
 */
export const currentReason = (rs: readonly Reason[], year: number,
  cc: string, account: string, period: string): Reason | undefined =>
  reasonsOf(rs, year, cc, account).find((r) => r.period === period &&
    r.state === "given");
