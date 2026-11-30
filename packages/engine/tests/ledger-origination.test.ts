import { describe, expect, it } from "vitest";
import {
  BUILTIN_RULES,
  dryRun,
  evaluateRule,
  ledgerFils,
  originationEvent,
  originationRules,
  receivableLeft,
  type AccountFacts,
  type PostingEventInput,
} from "../src/ledger";

const sub = originationRules("sub-ledger")[0]!;
const books = originationRules("books")[0]!;
const PAY = BUILTIN_RULES.find((r) => r.id === "pay-run")!;

const net = (lines: { accountCode: string; debit: bigint;
  credit: bigint }[], account: string): bigint => lines
  .filter((l) => l.accountCode === account)
  .reduce((n, l) => n + l.debit - l.credit, 0n);

describe("staff origination rule", () => {
  it("a loan debits 1110 and credits the mode's cash side", () => {
    const e = originationEvent("loan", ledgerFils(12_000_00n));
    const b = evaluateRule(books, e);
    expect(b.ok).toBe(true);
    if (!b.ok) return;
    expect(net(b.lines, "1110")).toBe(12_000_00n);
    expect(net(b.lines, "1010")).toBe(-12_000_00n);
    const s = evaluateRule(sub, e);
    expect(s.ok && net(s.lines, "1095")).toBe(-12_000_00n);
  });

  it("a fine or damage charge debits 1130; an advance debits 1110", () => {
    const f = evaluateRule(books, originationEvent("fine",
      ledgerFils(350_00n)));
    expect(f.ok && net(f.lines, "1130")).toBe(350_00n);
    const a = evaluateRule(books, originationEvent("advance",
      ledgerFils(5_000_00n)));
    expect(a.ok && net(a.lines, "1110")).toBe(5_000_00n);
  });

  it("is balanced for any mixed event and refuses a cash gap", () => {
    const mixed: PostingEventInput = { event: "staff-origination",
      groups: [{ department: null, headcount: 0, terms: {
        "origination.loan": 100n, "origination.advance": 50n,
        "origination.fine": 25n, "origination.cash": 175n } }] };
    const r = evaluateRule(books, mixed);
    expect(r.ok && r.total).toBe(175n);
    const gap: PostingEventInput = { ...mixed, groups: [{
      department: null, headcount: 0, terms: {
        "origination.loan": 100n, "origination.cash": 90n } }] };
    const bad = evaluateRule(books, gap);
    expect(bad.ok).toBe(false);
    expect(!bad.ok && bad.code).toBe("UNBALANCED");
  });

  it("passes its dry run on pay-confidential 1110 and 1130", () => {
    const facts = new Map<string, AccountFacts>([
      ["1110", { class: "pay-confidential", active: true }],
      ["1130", { class: "pay-confidential", active: true }],
      ["1010", { class: "cash", active: true }],
      ["1095", { class: "clearing", active: true }]]);
    const sample = originationEvent("loan", ledgerFils(1_000n));
    expect(dryRun(books, facts, sample)).toEqual([]);
    expect(dryRun(sub, facts, sample)).toEqual([]);
  });

  it("the receivable nets to its balance after the run takes instalments",
    () => {
      const loan = 12_000_00n;
      const instalment = 1_000_00n;
      const origin = evaluateRule(books, originationEvent("loan",
        ledgerFils(loan)));
      expect(origin.ok).toBe(true);
      if (!origin.ok) return;
      let books1110 = net(origin.lines, "1110");
      let taken = 0n;
      for (let month = 0; month < 3; month++) {
        // Each run credits 1110 by the instalment (deduction.loan).
        const run = evaluateRule(PAY, { event: "pay-run", groups: [
          { department: "d1", headcount: 3, terms: {
            "earnings.basic": 30_000_00n } },
          { department: null, headcount: 3, terms: {
            "net.file": 30_000_00n - instalment,
            "deduction.loan": instalment } }] });
        expect(run.ok).toBe(true);
        if (!run.ok) return;
        books1110 += net(run.lines, "1110");
        taken += instalment;
      }
      expect(books1110).toBe(loan - taken);
      expect(books1110).toBe(receivableLeft(loan, taken));
      expect(books1110).toBe(9_000_00n);
    });

  it("the receivable nets to the balance including an overpayment",
    () => {
      const loan = 12_000_00n;
      const over = 300_00n;
      const post = (kind: "loan" | "advance", n: bigint) => {
        const r = evaluateRule(books, originationEvent(kind,
          ledgerFils(n)));
        expect(r.ok).toBe(true);
        return r.ok ? net(r.lines, "1110") : 0n;
      };
      // An overpayment is originated as an advance; the run takes the
      // loan instalment and the overpayment through deduction.loan.
      let books1110 = post("loan", loan) + post("advance", over);
      const taken = 1_000_00n + over;
      const run = evaluateRule(PAY, { event: "pay-run", groups: [
        { department: "d1", headcount: 1, terms: {
          "earnings.basic": 5_000_00n } },
        { department: null, headcount: 1, terms: {
          "net.file": 5_000_00n - taken, "deduction.loan": taken } }] });
      expect(run.ok).toBe(true);
      if (!run.ok) return;
      books1110 += net(run.lines, "1110");
      expect(books1110).toBe(loan + over - taken);
      expect(books1110).toBe(receivableLeft(loan + over, taken));
      expect(books1110 >= 0n).toBe(true);
    });

  it("receivableLeft never goes below zero", () => {
    expect(receivableLeft(100n, 100n)).toBe(0n);
    expect(receivableLeft(100n, 140n)).toBe(0n);
    expect(receivableLeft(100n, 0n)).toBe(100n);
  });
});
