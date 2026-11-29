import { entriesOf, labelOf, rowsOf } from "./report-rows";
import {
  addOrNull,
  sumOrNull,
  type AccountFact,
  type AccountLabel,
  type AccountSums,
  type Amount,
} from "./report-types";

/**
 * The accounts of the standard chart templates that hold or clear cash:
 * the cash account (books), payments released not yet cleared and the
 * settlement control (spec 3.2, Appendix A). No account is typed as
 * cash, and the chart is the tenant's own, so a caller may name other
 * codes; a chart flag should replace this list.
 */
export const CASH_ACCOUNT_CODES: readonly string[] = ["1010", "1090",
  "1095"];

export interface CashRow extends AccountLabel {
  opening: Amount;
  /** Debits in the window: money in, or released into the account. */
  inflow: Amount;
  /** Credits in the window. */
  outflow: Amount;
  closing: Amount;
}

/** One month of movement over all the cash accounts, as SQL gives it. */
export interface CashMonthSums {
  /** "YYYY-MM". */
  period: string;
  debit: bigint;
  credit: bigint;
  maskedIn: number;
}

export interface CashMonth {
  period: string;
  inflow: Amount;
  outflow: Amount;
  net: Amount;
}

export interface CashView {
  accounts: CashRow[];
  months: CashMonth[];
  totals: { opening: Amount; inflow: Amount; outflow: Amount;
    closing: Amount };
}

/** The cash accounts' balances and their month-by-month movement. */
export function buildCashView(facts: readonly AccountFact[],
  sums: readonly AccountSums[], months: readonly CashMonthSums[],
  canSeePay: boolean): CashView {
  const accounts = rowsOf<CashRow>(entriesOf(facts, sums), canSeePay, (e) => {
    const s = e.sums;
    const opening = s.maskedBefore > 0 ? null
      : s.openingDebit - s.openingCredit;
    const hidden = s.maskedIn > 0;
    const inflow = hidden ? null : s.debit;
    const outflow = hidden ? null : s.credit;
    const closing = hidden ? null : addOrNull(opening, s.debit - s.credit);
    return { ...labelOf(e.fact, closing === null), opening, inflow,
      outflow, closing };
  }, (label) => ({ ...label, opening: null, inflow: null, outflow: null,
    closing: null }));
  const rows: CashMonth[] = months.map((m) => {
    const hidden = m.maskedIn > 0;
    return { period: m.period, inflow: hidden ? null : m.debit,
      outflow: hidden ? null : m.credit,
      net: hidden ? null : m.debit - m.credit };
  });
  const col = (k: "opening" | "inflow" | "outflow" | "closing") =>
    sumOrNull(accounts.map((r) => r[k]));
  return { accounts, months: rows, totals: { opening: col("opening"),
    inflow: col("inflow"), outflow: col("outflow"),
    closing: col("closing") } };
}
