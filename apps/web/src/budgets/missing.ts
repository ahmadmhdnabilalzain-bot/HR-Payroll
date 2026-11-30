import { splitKey, type BudgetsState } from "./model";
import { currentReason } from "./world";

/**
 * How many variance lines have no reason: a number of this module's own
 * (never an approvals-inbox decision). The ledger's actuals load as a
 * lazy chunk, so which lines are over the threshold is worked out by the
 * Budget against actual page when it is open and kept here for the
 * navigation count and the To-do. The kept list is tied to the budgets,
 * the rule and the viewer's pay permission it came from; the reasons are
 * read fresh each time, so giving a reason lowers the count at once.
 * Until the page has worked it out the count reads "not known" (0).
 */
let known: { stamp: string; needing: string[] } | null = null;

export const stampOf = (p: BudgetsState, month: string, payOk: boolean):
  string => JSON.stringify([month, payOk, p.settings, p.budgets.map((b) =>
  [b.id, b.state])]);

/** `needing`: "cost centre|account" of each line over the threshold. */
export function noteMissing(p: BudgetsState, month: string, payOk: boolean,
  needing: string[]): void {
  known = { stamp: stampOf(p, month, payOk), needing };
}

/** The lines still without a reason for the month ("YYYY-MM"). */
export function missingKeys(p: BudgetsState, month: string,
  payOk: boolean): string[] {
  if (known === null || known.stamp !== stampOf(p, month, payOk)) return [];
  const year = Number(month.slice(0, 4));
  return known.needing.filter((k) => {
    const [cc, account] = splitKey(k);
    return currentReason(p.reasons, year, cc, account, month) === undefined;
  });
}

export const missingCount = (p: BudgetsState, month: string,
  payOk: boolean): number => missingKeys(p, month, payOk).length;
