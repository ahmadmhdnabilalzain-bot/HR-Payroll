import { describe, expect, it } from "vitest";
import {
  BalanceSheet,
  DimensionReport,
  EXAMPLES,
  GeneralLedger,
  ledgerMoneyFils,
  ProfitAndLoss,
  TrialBalance,
} from "../src/index";

const fils = (v: string | null): bigint => ledgerMoneyFils(v!)!;
const add = (xs: (string | null)[]) => xs.reduce((a, x) => a + fils(x), 0n);

/** The report examples tell one story: the headline pay run. */
describe("report examples add up", () => {
  const tb = TrialBalance.parse(EXAMPLES.TrialBalance);
  it("the trial balance rows sum to its totals and balance", () => {
    expect(add(tb.rows.map((r) => r.debit))).toBe(fils(tb.totals.debit));
    expect(add(tb.rows.map((r) => r.credit))).toBe(fils(tb.totals.credit));
    expect(fils(tb.totals.debit)).toBe(fils(tb.totals.credit));
    expect(add(tb.rows.map((r) => r.closing))).toBe(0n);
    expect(tb.totals.debit).toBe("938680.94");
  });

  it("the profit and loss and the balance sheet read the same run", () => {
    const pl = ProfitAndLoss.parse(EXAMPLES.ProfitAndLoss);
    expect(add(pl.expenses.rows.map((r) => r.amount)))
      .toBe(fils(pl.expenses.total));
    expect(fils(pl.result)).toBe(-fils(pl.expenses.total));
    const bs = BalanceSheet.parse(EXAMPLES.BalanceSheet);
    expect(add(bs.liabilities.rows.map((r) => r.amount)))
      .toBe(fils(bs.liabilities.total));
    expect(fils(bs.liabilitiesAndEquity)).toBe(fils(bs.liabilities.total)
      + fils(bs.equity.total) + fils(bs.resultToDate));
    expect(fils(bs.assets.total)).toBe(fils(bs.liabilitiesAndEquity));
    expect(bs.resultToDate).toBe(pl.result);
  });

  it("the departments and the ledger lines reach the same figures", () => {
    const d = DimensionReport.parse(EXAMPLES.DimensionReport);
    expect(add(d.rows.map((r) => r.debit))).toBe(fils(d.totals.debit));
    expect(d.totals.debit).toBe("938680.94");
    const g = GeneralLedger.parse(EXAMPLES.GeneralLedger);
    expect(add(g.lines.map((l) => l.debit))).toBe(fils(g.closing));
    expect(g.lines.at(-1)!.balance).toBe(g.closing);
  });
});
