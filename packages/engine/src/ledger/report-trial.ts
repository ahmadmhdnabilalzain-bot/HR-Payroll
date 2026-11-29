import { entriesOf, labelOf, rowsOf } from "./report-rows";
import {
  addOrNull,
  netOf,
  onWrongSide,
  sumOrNull,
  sumsBalance,
  type AccountFact,
  type AccountLabel,
  type AccountSums,
  type Amount,
} from "./report-types";

/**
 * The trial balance row. Opening and closing are signed (debit minus
 * credit); debit and credit are the window's two totals.
 */
export interface TrialRow extends AccountLabel {
  opening: Amount;
  debit: Amount;
  credit: Amount;
  closing: Amount;
  /** The balance sits on the side opposite the account's own. */
  wrongSide: boolean | null;
}

export interface TrialTotals {
  opening: Amount;
  debit: Amount;
  credit: Amount;
  closing: Amount;
}

export interface TrialBalance {
  rows: TrialRow[];
  totals: TrialTotals;
  /** Debits equal credits over every line, hidden ones included. */
  balanced: boolean;
}

const HIDDEN = { opening: null, debit: null, credit: null, closing: null,
  wrongSide: null } as const;

/**
 * The trial balance: per account, the balance before the window, the
 * window's debits and credits, and the balance at its end. Accounts
 * with no line to the window's end are left out. `balanced` is read
 * from the raw sums, so it holds even when every amount is withheld.
 */
export function buildTrialBalance(facts: readonly AccountFact[],
  sums: readonly AccountSums[], canSeePay: boolean): TrialBalance {
  const rows = rowsOf<TrialRow>(entriesOf(facts, sums), canSeePay, (e) => {
    const s = e.sums;
    const opening = s.maskedBefore > 0 ? null
      : netOf(s.openingDebit, s.openingCredit);
    const hiddenMove = s.maskedIn > 0;
    const debit = hiddenMove ? null : s.debit;
    const credit = hiddenMove ? null : s.credit;
    const closing = hiddenMove ? null : addOrNull(opening,
      s.debit - s.credit);
    return { ...labelOf(e.fact, closing === null), opening, debit, credit,
      closing, wrongSide: closing === null ? null
        : onWrongSide(e.fact, closing) };
  }, (label) => ({ ...label, ...HIDDEN }));
  const col = (k: "opening" | "debit" | "credit" | "closing") =>
    sumOrNull(rows.map((r) => r[k]));
  return { rows, balanced: sumsBalance(sums), totals: {
    opening: col("opening"), debit: col("debit"), credit: col("credit"),
    closing: col("closing") } };
}
