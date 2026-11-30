import { describe, expect, it } from "vitest";
import {
  statementsAccount,
  statementsBalance,
  statementsCash,
  statementsChecks,
  statementsIncome,
  statementsJournalNumbers,
  statementsPeriods,
  statementsPriorPeriod,
  statementsSupplier,
  statementsTrial,
  type AccountFact,
  type StatementsJournal,
  type StatementsSupplierDoc,
} from "../src/index";

const f = (code: string, type: AccountFact["type"]): AccountFact => ({
  code, name: `Account ${code}`, nameAr: "حساب", type,
  accountClass: "normal",
  normalSide: type === "asset" || type === "expense" ? "debit" : "credit",
  contra: false, wrongSide: "show" });
const FACTS = [f("1010", "asset"), f("1120", "asset"),
  f("2010", "liability"), f("3010", "equity"), f("4010", "income"),
  f("6120", "expense")];

let n = 0;
const j = (date: string, lines: [string, number, number][]):
  StatementsJournal => {
  n += 1;
  return { id: `j${n}`, number: `MJ-${String(n).padStart(4, "0")}`, date,
    memo: `memo ${n}`, lines: lines.map(([account, d, c]) => ({ account,
      debit: BigInt(d), credit: BigInt(c) })) };
};

const JOURNALS: StatementsJournal[] = [
  j("2026-08-05", [["1010", 100_000_00, 0], ["3010", 0, 100_000_00]]),
  j("2026-09-10", [["1010", 20_000_00, 0], ["4010", 0, 20_000_00]]),
  j("2026-09-20", [["6120", 5_000_00, 0], ["2010", 0, 5_000_00]]),
  j("2026-10-03", [["1010", 30_000_00, 0], ["4010", 0, 30_000_00]]),
  j("2026-10-15", [["6120", 8_000_00, 0], ["1010", 0, 8_000_00]]),
  j("2026-10-20", [["2010", 5_000_00, 0], ["1010", 0, 5_000_00]]),
  j("2026-10-25", [["1120", 1_200_00, 0], ["1010", 0, 1_200_00]]),
];

describe("statements: income statement and comparative", () => {
  it("counts only the month, with the prior month beside it", () => {
    const s = statementsIncome(JOURNALS, FACTS, "2026-10", true);
    expect(s.prior).toBe("2026-09");
    expect(s.income.total).toBe(30_000_00n);
    expect(s.income.priorTotal).toBe(20_000_00n);
    expect(s.expenses.total).toBe(8_000_00n);
    expect(s.expenses.priorTotal).toBe(5_000_00n);
    expect(s.result).toBe(22_000_00n);
    expect(s.priorResult).toBe(15_000_00n);
  });

  it("has no comparative unless asked", () => {
    const s = statementsIncome(JOURNALS, FACTS, "2026-10", false);
    expect(s.prior).toBeNull();
    expect(s.priorResult).toBeNull();
    expect(s.income.rows.every((r) => r.prior === null)).toBe(true);
  });

  it("compares January with the December before", () => {
    expect(statementsPriorPeriod("2027-01")).toBe("2026-12");
    expect(statementsPriorPeriod("2026-10")).toBe("2026-09");
  });

  it("keeps a row that only the prior month had", () => {
    const only = [...JOURNALS, j("2026-09-22", [["6120", 1_00, 0],
      ["1010", 0, 1_00]])];
    const s = statementsIncome(only, [...FACTS, f("6130", "expense")],
      "2026-10", true);
    expect(s.expenses.rows.length).toBe(1);
    const gone = statementsIncome([...only, j("2026-09-23",
      [["6130", 7_00, 0], ["1010", 0, 7_00]])], [...FACTS,
      f("6130", "expense")], "2026-10", true);
    const row = gone.expenses.rows.find((r) => r.code === "6130");
    expect(row?.amount).toBe(0n);
    expect(row?.prior).toBe(7_00n);
  });
});

describe("statements: balance sheet ties", () => {
  it("assets equal liabilities, equity and the result to date", () => {
    for (const p of ["2026-08", "2026-09", "2026-10", "2026-11"]) {
      const b = statementsBalance(JOURNALS, FACTS, p, true);
      expect(b.assets.total).toBe(b.liabilitiesAndEquity);
      expect(b.priorLiabilitiesAndEquity).toBe(b.assets.priorTotal);
    }
  });

  it("carries the prior month's position", () => {
    const b = statementsBalance(JOURNALS, FACTS, "2026-10", true);
    expect(b.prior).toBe("2026-09");
    expect(b.assets.priorTotal).toBe(120_000_00n);
    expect(b.resultToDate).toBe(37_000_00n);
    expect(b.priorResultToDate).toBe(15_000_00n);
  });
});

describe("statements: cash flow (indirect) ties to the cash accounts", () => {
  it("net change is result plus the other accounts' movement", () => {
    const c = statementsCash(JOURNALS, FACTS, "2026-10", true);
    expect(c.result).toBe(22_000_00n);
    expect(c.assets.total).toBe(-1_200_00n);
    expect(c.liabilities.total).toBe(-5_000_00n);
    expect(c.net).toBe(15_800_00n);
    expect(c.opening).toBe(120_000_00n);
    expect(c.closing).toBe(135_800_00n);
    expect(c.closing).toBe(c.accountsBalance);
    expect(c.priorOpening).toBe(100_000_00n);
    expect(c.priorClosing).toBe(120_000_00n);
  });

  it("holds every month and every check", () => {
    for (const p of ["2026-08", "2026-09", "2026-10", "2026-11"]) {
      const k = statementsChecks(JOURNALS, FACTS, p);
      expect(k).toEqual({ trialBalanced: true, balanceTies: true,
        cashTies: true, ok: true });
    }
  });
});

describe("statements: the trial balance always balances", () => {
  it("equal totals to each month", () => {
    for (const p of ["2026-08", "2026-10"]) {
      const t = statementsTrial(JOURNALS, FACTS, p);
      expect(t.balanced).toBe(true);
      expect(t.totals.debit).toBe(t.totals.credit);
    }
  });
});

describe("statements: a closed month does not move", () => {
  it("a later posting leaves an earlier month as it was", () => {
    const before = [
      statementsIncome(JOURNALS, FACTS, "2026-09", true),
      statementsBalance(JOURNALS, FACTS, "2026-09", true),
      statementsCash(JOURNALS, FACTS, "2026-09", true),
      statementsTrial(JOURNALS, FACTS, "2026-09"),
      statementsAccount(JOURNALS, "1010", "2026-09")];
    const later = [...JOURNALS, j("2026-11-02", [["1010", 9_00, 0],
      ["4010", 0, 9_00]]), j("2026-12-02", [["6120", 3_00, 0],
      ["2010", 0, 3_00]])];
    const after = [
      statementsIncome(later, FACTS, "2026-09", true),
      statementsBalance(later, FACTS, "2026-09", true),
      statementsCash(later, FACTS, "2026-09", true),
      statementsTrial(later, FACTS, "2026-09"),
      statementsAccount(later, "1010", "2026-09")];
    expect(after).toEqual(before);
    expect(statementsIncome(later, FACTS, "2026-11", false).result)
      .toBe(9_00n);
  });
});

describe("statements: account statement", () => {
  it("opens, runs and closes", () => {
    const a = statementsAccount(JOURNALS, "1010", "2026-10");
    expect(a.opening).toBe(120_000_00n);
    expect(a.lines.map((l) => l.running)).toEqual([150_000_00n,
      142_000_00n, 137_000_00n, 135_800_00n]);
    expect(a.debit).toBe(30_000_00n);
    expect(a.credit).toBe(14_200_00n);
    expect(a.closing).toBe(135_800_00n);
    expect(a.closing).toBe(a.lines[a.lines.length - 1]!.running);
  });

  it("an empty month keeps the opening as the closing", () => {
    const a = statementsAccount(JOURNALS, "1010", "2026-11");
    expect(a.lines).toEqual([]);
    expect(a.closing).toBe(a.opening);
    expect(a.opening).toBe(135_800_00n);
  });

  it("names the journals behind a figure", () => {
    const nums = statementsJournalNumbers(JOURNALS, "4010", "2026-10",
      "month");
    expect(nums.length).toBe(1);
    expect(statementsJournalNumbers(JOURNALS, "4010", "2026-10",
      "to-date").length).toBe(2);
  });
});

describe("statements: months to pick", () => {
  it("runs from the first posting to the later of last and today", () => {
    expect(statementsPeriods([], "2026-10-27")).toEqual([]);
    expect(statementsPeriods(JOURNALS, "2026-11-30"))
      .toEqual(["2026-08", "2026-09", "2026-10", "2026-11"]);
  });
});

describe("statements: supplier statement", () => {
  const docs: StatementsSupplierDoc[] = [
    { id: "b1", date: "2026-09-02", kind: "bill", ref: "INV-1",
      amount: 1_000_00n },
    { id: "b2", date: "2026-10-04", kind: "bill", ref: "INV-2",
      amount: 500_00n },
    { id: "c1", date: "2026-10-06", kind: "credit-note", ref: "CN-1",
      amount: 100_00n },
    { id: "p1", date: "2026-10-09", kind: "payment", ref: "PB-0001",
      amount: 1_000_00n },
    { id: "b3", date: "2026-11-01", kind: "bill", ref: "INV-3",
      amount: 7_00n }];

  it("carries what is owed line by line", () => {
    const s = statementsSupplier(docs, "2026-10");
    expect(s.opening).toBe(1_000_00n);
    expect(s.lines.map((l) => l.running)).toEqual([1_500_00n, 1_400_00n,
      400_00n]);
    expect(s.billed).toBe(500_00n);
    expect(s.settled).toBe(1_100_00n);
    expect(s.closing).toBe(400_00n);
  });

  it("leaves later documents out", () => {
    expect(statementsSupplier(docs, "2026-09").closing).toBe(1_000_00n);
  });
});
