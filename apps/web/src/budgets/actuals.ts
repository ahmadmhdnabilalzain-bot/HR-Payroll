import type { Journal } from "../ledger/derive";
import { COMPANY, isBudgetAccount, isIncome } from "./chart";
import { keyOf, MONTH_COUNT } from "./model";

/** Twelve months of an actual, in fils; a reversal may make one negative. */
export type Actuals = Map<string, number[]>;

/**
 * Actuals from the built ledger's journals, per cost centre, account and
 * month of one year. Only the income and expense accounts count. An
 * expense is debit minus credit; income is credit minus debit. A line
 * with no department (or one that is not a cost centre) is the
 * Company's. Read only: nothing is posted from here.
 */
export function actualsOf(journals: readonly Pick<Journal, "period" |
  "lines">[], year: number, centres: ReadonlySet<string>):
  Actuals {
  const out: Actuals = new Map();
  for (const j of journals) {
    if (!j.period.startsWith(`${year}-`)) continue;
    const m = Number(j.period.slice(5, 7)) - 1;
    if (!(m >= 0 && m < MONTH_COUNT)) continue;
    for (const l of j.lines) {
      if (!isBudgetAccount(l.account)) continue;
      const cc = l.department !== null && centres.has(l.department)
        ? l.department : COMPANY;
      const k = keyOf(cc, l.account);
      const row = out.get(k) ?? Array.from({ length: MONTH_COUNT }, () => 0);
      const net = isIncome(l.account) ? l.credit - l.debit
        : l.debit - l.credit;
      row[m] = (row[m] ?? 0) + Number(net);
      out.set(k, row);
    }
  }
  return out;
}
