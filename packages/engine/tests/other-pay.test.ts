import { describe, expect, it } from "vitest";
import {
  convertToFils,
  dryRun,
  evaluateRule,
  fils,
  matchStatement,
  otherPayAccrual,
  otherPayRelease,
  otherPayRules,
  parseAed,
  POSTING_EVENTS,
  POSTING_TERMS,
  type OtherPayFacts,
  type OtherPayType,
} from "../src";

const ACCRUAL = otherPayRules.find((r) => r.id === "other-payment")!;
const RELEASE = otherPayRules.find((r) => r.id === "other-payment-release")!;
const TYPES: OtherPayType[] = ["bonus", "commission", "settlement",
  "reimbursement", "rectification"];

const lines = (r: ReturnType<typeof evaluateRule>) => {
  if (!r.ok) throw new Error(`${r.code} ${r.detail}`);
  return r.lines.map((l) => `${l.accountCode} ${l.debit}/${l.credit}`);
};

describe("Other payment rules (LEDGER 24ba)", () => {
  it("own events and terms, in the engine's lists", () => {
    expect(POSTING_EVENTS).toContain("other-payment");
    expect(POSTING_EVENTS).toContain("other-payment-release");
    expect(POSTING_TERMS).toContain("other.owed");
    expect(POSTING_TERMS).toContain("other.reimbursement");
    expect(ACCRUAL.series).toBe("OP");
  });

  it("accrual: Dr 5090 Other pay, Cr 2020 accrued expenses", () => {
    const e = otherPayAccrual({ type: "bonus", returnedLine: false },
      250_000n)!;
    expect(lines(evaluateRule(ACCRUAL, e))).toEqual([
      "5090 250000/0", "2020 0/250000"]);
  });

  it("a reimbursement is owed in 2130, not 2020", () => {
    const e = otherPayAccrual({ type: "reimbursement",
      returnedLine: false }, 4_000n)!;
    expect(lines(evaluateRule(ACCRUAL, e))).toEqual([
      "5090 4000/0", "2130 0/4000"]);
  });

  it("a returned line is never expensed twice: no accrual at all", () => {
    expect(otherPayAccrual({ type: "rectification", returnedLine: true },
      9_900n)).toBeNull();
    const rel = otherPayRelease({ type: "rectification",
      returnedLine: true }, 9_900n);
    // Cleared from salaries payable (2110), released to 1090.
    expect(lines(evaluateRule(RELEASE, rel))).toEqual([
      "2110 9900/0", "1090 0/9900"]);
  });

  it("a pay-error rectification is expensed once, in its own entry", () => {
    const f: OtherPayFacts = { type: "rectification", returnedLine: false };
    expect(lines(evaluateRule(ACCRUAL, otherPayAccrual(f, 700n)!)))
      .toEqual(["5090 700/0", "2020 0/700"]);
    expect(lines(evaluateRule(RELEASE, otherPayRelease(f, 700n))))
      .toEqual(["2020 700/0", "1090 0/700"]);
  });

  it("a settlement is accrued like the others: no link to a booked " +
    "final settlement, so 2110 is never assumed owed", () => {
    const f: OtherPayFacts = { type: "settlement", returnedLine: false };
    expect(lines(evaluateRule(ACCRUAL, otherPayAccrual(f, 19_170_227n)!)))
      .toEqual(["5090 19170227/0", "2020 0/19170227"]);
    expect(lines(evaluateRule(RELEASE, otherPayRelease(f, 19_170_227n))))
      .toEqual(["2020 19170227/0", "1090 0/19170227"]);
  });

  it("the shipped rules pass the dry run on class-normal accounts", () => {
    const accounts = new Map(["5090", "2020", "2130", "2110", "1090"]
      .map((c): [string, { active: boolean; class: string }] => [c,
        { active: true, class: c === "5090" || c === "2110"
          ? "pay-confidential" : "normal" }]));
    const f: OtherPayFacts = { type: "reimbursement", returnedLine: false };
    expect(dryRun(ACCRUAL, accounts, otherPayAccrual(f, 4_000n)!))
      .toEqual([]);
    expect(dryRun(RELEASE, accounts, otherPayRelease(f, 4_000n)))
      .toEqual([]);
    const g: OtherPayFacts = { type: "bonus", returnedLine: false };
    expect(dryRun(ACCRUAL, accounts, otherPayAccrual(g, 5n)!)).toEqual([]);
  });

  it("every type balances on accrual and on release", () => {
    for (const type of TYPES) {
      for (const returnedLine of [false, true]) {
        const f = { type, returnedLine };
        const a = otherPayAccrual(f, 123_456n);
        if (a !== null) {
          const r = evaluateRule(ACCRUAL, a);
          expect(r.ok, `${type} accrual`).toBe(true);
          if (r.ok) expect(r.total).toBe(123_456n);
        }
        const r = evaluateRule(RELEASE, otherPayRelease(f, 123_456n));
        expect(r.ok, `${type} release`).toBe(true);
        if (r.ok) expect(r.total).toBe(123_456n);
      }
    }
  });

  it("accrual then release leaves the owed account at zero", () => {
    const f: OtherPayFacts = { type: "commission", returnedLine: false };
    const net = new Map<string, bigint>();
    for (const [rule, ev] of [[ACCRUAL, otherPayAccrual(f, 5_555n)!],
      [RELEASE, otherPayRelease(f, 5_555n)]] as const) {
      const r = evaluateRule(rule, ev);
      if (!r.ok) throw new Error(r.code);
      for (const l of r.lines) {
        net.set(l.accountCode, (net.get(l.accountCode) ?? 0n) +
          l.debit - l.credit);
      }
    }
    expect(net.get("2020")).toBe(0n);
    expect(net.get("5090")).toBe(5_555n);
    expect(net.get("1090")).toBe(-5_555n);
  });
});

describe("foreign currency is converted once", () => {
  it("100.00 at 3.6725 is 367.25 AED exactly", () => {
    expect(convertToFils(parseAed("100.00"), "3.6725")).toBe(36_725n);
  });

  it("rounds half up once, on the whole amount", () => {
    // 33.33 x 3.6725 = 122.40... AED: 12240.1425 fils-hundredths.
    expect(convertToFils(parseAed("33.33"), "3.6725")).toBe(12_240n);
    // Converting a line at a time and adding would differ: three
    // lines of 0.01 at 3.6725 are 4 each (12 in all), the whole 0.03
    // is 11.0175, which is 11. One conversion is the rule.
    expect(convertToFils(fils(1n), "3.6725") * 3n).toBe(12n);
    expect(convertToFils(fils(3n), "3.6725")).toBe(11n);
    // Exactly half goes up; just under half of one fils goes to zero.
    expect(convertToFils(fils(1n), "0.5")).toBe(1n);
    expect(convertToFils(fils(2n), "0.49999999")).toBe(1n);
  });

  it("refuses a bad rate or an amount that rounds to nothing", () => {
    expect(() => convertToFils(fils(100n), "0")).toThrow();
    expect(() => convertToFils(fils(100n), "-1")).toThrow();
    expect(() => convertToFils(fils(100n), "1.123456789")).toThrow();
    expect(() => convertToFils(fils(0n), "3.6725")).toThrow();
    expect(() => convertToFils(fils(1n), "0.1")).toThrow();
  });
});

describe("the statement check", () => {
  const pay = { amount: fils(250_000n), reference: "ZDB-0001234" };
  const line = { reference: "zdb-0001234", amount: fils(250_000n),
    direction: "debit" as const };
  it("a debit for the same fils with the same reference matches", () => {
    expect(matchStatement(pay, line)).toBeNull();
    expect(matchStatement(pay, { ...line, reference: " ZDB-0001234 " }))
      .toBeNull();
  });
  it("names why a line is not the payment", () => {
    expect(matchStatement(pay, { ...line, direction: "credit" }))
      .toBe("direction");
    expect(matchStatement(pay, { ...line, amount: fils(250_001n) }))
      .toBe("amount");
    expect(matchStatement(pay, { ...line, reference: "OTHER-1" }))
      .toBe("reference");
  });
});
