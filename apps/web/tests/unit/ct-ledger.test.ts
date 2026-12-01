import { describe, expect, it } from "vitest";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { buildLedger, type Journal } from "../../src/ledger/derive";
import { booksJournalsOf } from "../../src/ledger/income";
import { isRegisterJournal, REGISTER_PREFIX } from "../../src/ledger/register";
import { sourcesOf } from "../../src/ledger/sources";
import { SEEDED_IDS } from "../../src/sales/seed";
import {
  ctReadyFor,
  ctView,
  ledgerIncomeIn,
} from "../../src/taxreturns/ct";
import { vatView } from "../../src/taxreturns/vat";

/**
 * The corporate tax page works from the ledger alone (s3). The register's
 * fee income is posted once, in the ledger, so the page never adds a
 * second copy beside the ledger income. Expected figures (fils):
 * ledger income 1,034,020,000 (the register 1,028,720,000 and 4010's
 * 5,300,000), expenses 2,354,000, profit 1,031,666,000 (10,316,660.00).
 * The old double count would have been 2,060,386,000 (20,603,860.00).
 */
const AS_OF = "2026-10-27";
const PERIOD_START = "2026-07-01";
const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const ON: DemoState = INITIAL;
const journals = (s: DemoState = ON): Journal[] =>
  booksJournalsOf(s, AS_OF);
const fullOf = (s: DemoState): Journal[] =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay)).journals;

describe("the tax profit is worked out once, from the ledger", () => {
  it("is 10,316,660.00, never the double count of 20,603,860.00", () => {
    const v = ctView(journals(), ON.taxReturns, AS_OF);
    expect(v.profit).toBe(1_031_666_000n);
    expect(v.profit).not.toBe(2_060_386_000n);
    expect(v.result.taxableIncome).toBe(1_031_666_000n);
    expect(v.revenue).toBe(1_034_020_000n);
  });

  it("shows the register as its own line, and 4010 beside it", () => {
    const v = ctView(journals(), ON.taxReturns, AS_OF);
    expect(v.sales).toBe(1_028_720_000n);
    expect(v.income.map((a) => [a.code, a.amount])).toEqual([["4010",
      5_300_000n]]);
    expect(v.incomeTotal).toBe(1_034_020_000n);
    expect(v.expenseTotal).toBe(2_354_000n);
  });

  it("counts the register's income once, beside the books' income", () => {
      const all = journals();
      const register = all.filter((j) => isRegisterJournal(j.id));
      const books = all.filter((j) => !isRegisterJournal(j.id));
      const once = ctView(all, ON.taxReturns, AS_OF).profit;
      // The register alone adds 1,028,720,000 on top of the books: the
      // profit is that once, and the ledger's income is the same total.
      expect(ledgerIncomeIn(register, PERIOD_START, AS_OF))
        .toBe(1_028_720_000n);
      expect(once - ledgerIncomeIn(books, PERIOD_START, AS_OF))
        .toBe(1_028_720_000n - 2_354_000n);
    });
});

describe("the reducer and the screen read the same ledger", () => {
  it("income in the reducer's journals equals the full ledger's", () => {
    const full = fullOf(ON);
    const reducer = journals();
    expect(ledgerIncomeIn(reducer, PERIOD_START, AS_OF))
      .toBe(ledgerIncomeIn(full, PERIOD_START, AS_OF));
    expect(ledgerIncomeIn(full, PERIOD_START, AS_OF)).toBe(1_034_020_000n);
  });

  it("the small business relief's revenue test reads ledger income", () => {
    const revenue = ledgerIncomeIn(journals(), PERIOD_START, AS_OF);
    expect(ctReadyFor(ON.taxReturns, AS_OF, revenue)).toBe(true);
  });

  it("the VAT output in the reducer's journals equals the page's", () => {
    const full = fullOf(ON);
    const a = vatView(ON.payables, ON.taxReturns, AS_OF, ON, journals());
    const b = vatView(ON.payables, ON.taxReturns, AS_OF, ON, full);
    expect(a.output).toEqual(b.output);
    expect(a.output.ledger).toBe(27_722_000n);
  });
});

describe("no sale posts twice", () => {
  const all = fullOf(ON);

  it("every journal id is unique in the ledger", () => {
    const ids = all.map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("the register's ids never collide with the sales module's", () => {
    const reg = all.filter((j) => isRegisterJournal(j.id));
    const mod = all.filter((j) => j.id.startsWith("auto:sales:") ||
      j.id.startsWith("open:sales:"));
    expect(reg.length).toBe(17);
    expect(mod.length).toBeGreaterThan(0);
    for (const j of reg) expect(j.id.startsWith(REGISTER_PREFIX)).toBe(true);
    const regIds = new Set(reg.map((j) => j.id));
    expect(mod.some((j) => regIds.has(j.id))).toBe(false);
  });

  it("each seeded invoice posts once, as the demo opening", () => {
    const invoices = [...SEEDED_IDS].filter((id) => id.startsWith("inv"));
    expect(invoices.length).toBeGreaterThan(0);
    for (const id of invoices) {
      const hits = all.filter((j) => j.id === `open:sales:inv:${id}` ||
        j.id === `auto:sales:inv:${id}`);
      expect(hits.length, id).toBe(1);
    }
  });
});
