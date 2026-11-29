import { entriesOf, labelOf, rowsOf, type Entry } from "./report-rows";
import {
  natural,
  onWrongSide,
  sumOrNull,
  sumsBalance,
  type AccountFact,
  type AccountLabel,
  type AccountSums,
  type Amount,
} from "./report-types";

/**
 * A statement line. `amount` is on the account's natural side (an
 * income, liability or equity account as credit minus debit, an asset
 * or expense as debit minus credit), so a contra account is negative.
 */
export interface StatementRow extends AccountLabel {
  amount: Amount;
  wrongSide: boolean | null;
}

export interface StatementSection {
  rows: StatementRow[];
  total: Amount;
}

export interface ProfitAndLoss {
  income: StatementSection;
  expenses: StatementSection;
  /** Income minus expenses; null when any line is withheld. */
  result: Amount;
}

export interface BalanceSheet {
  assets: StatementSection;
  liabilities: StatementSection;
  equity: StatementSection;
  /**
   * Income minus expenses to the date. Nothing books a closing entry,
   * so the sheet balances only with this computed line (spec 3.3).
   */
  resultToDate: Amount;
  liabilitiesAndEquity: Amount;
  /** Assets equal liabilities, equity and the result, from raw sums. */
  balanced: boolean;
}

/** The net (debit minus credit) of the window, or the whole history. */
type Basis = "window" | "to-date";

function amountOf(e: Entry, basis: Basis): Amount {
  const s = e.sums;
  const hidden = basis === "window" ? s.maskedIn > 0
    : s.maskedIn + s.maskedBefore > 0;
  if (hidden) return null;
  const net = basis === "window" ? s.debit - s.credit
    : s.openingDebit - s.openingCredit + s.debit - s.credit;
  return natural(e.fact.type, net);
}

function section(entries: readonly Entry[], canSeePay: boolean,
  basis: Basis): StatementSection {
  const rows = rowsOf<StatementRow>(entries, canSeePay, (e) => {
    const amount = amountOf(e, basis);
    const s = e.sums;
    const net = s.openingDebit - s.openingCredit + s.debit - s.credit;
    return { ...labelOf(e.fact, amount === null), amount,
      wrongSide: amount === null || basis === "window" ? null
        : onWrongSide(e.fact, net) };
  }, (label) => ({ ...label, amount: null, wrongSide: null }));
  return { rows, total: sumOrNull(rows.map((r) => r.amount)) };
}

const ofType = (all: readonly Entry[], t: AccountFact["type"]) =>
  all.filter((e) => e.fact.type === t);

const minus = (a: Amount, b: Amount): Amount =>
  a === null || b === null ? null : a - b;

/** Income and expense accounts over the window. */
export function buildProfitAndLoss(facts: readonly AccountFact[],
  sums: readonly AccountSums[], canSeePay: boolean): ProfitAndLoss {
  const all = entriesOf(facts, sums);
  const income = section(ofType(all, "income"), canSeePay, "window");
  const expenses = section(ofType(all, "expense"), canSeePay, "window");
  return { income, expenses, result: minus(income.total, expenses.total) };
}

/**
 * The position to a date: assets, liabilities, equity, and the result
 * to date as its own line. `sums` must cover every account (income and
 * expense too) so the result is whole.
 */
export function buildBalanceSheet(facts: readonly AccountFact[],
  sums: readonly AccountSums[], canSeePay: boolean): BalanceSheet {
  const all = entriesOf(facts, sums);
  const assets = section(ofType(all, "asset"), canSeePay, "to-date");
  const liabilities = section(ofType(all, "liability"), canSeePay,
    "to-date");
  const equity = section(ofType(all, "equity"), canSeePay, "to-date");
  const income = section(ofType(all, "income"), canSeePay, "to-date");
  const expenses = section(ofType(all, "expense"), canSeePay, "to-date");
  const resultToDate = minus(income.total, expenses.total);
  const liabilitiesAndEquity = sumOrNull([liabilities.total, equity.total,
    resultToDate]);
  return { assets, liabilities, equity, resultToDate,
    liabilitiesAndEquity, balanced: sumsBalance(sums) };
}
