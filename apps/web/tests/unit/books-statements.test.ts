import {
  statementsBalance,
  statementsCash,
  statementsChecks,
  statementsIncome,
  statementsSupplier,
  type LedgerFils,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { factsOf } from "../../src/ledger/accounts";
import type { Journal } from "../../src/ledger/derive";
import { PAYABLES_INITIAL } from "../../src/payables/model";
import { AREAS } from "../../src/books/statements/areas";
import { statementsAudit } from "../../src/books/statements/audit";
import {
  balanceBuilt,
  cashBuilt,
  incomeBuilt,
} from "../../src/books/statements/build";
import { journalsIn, supplierDocs } from "../../src/books/statements/data";
import type { Ctx } from "../../src/books/statements/explain";
import { whyNotStatements } from "../../src/books/statements/rules";
import {
  WORDS,
  say,
  type WordKey,
} from "../../src/books/statements/words";
import type { BooksDraftEvent } from "../../src/books/types";

const L = (v: number): LedgerFils => BigInt(v) as LedgerFils;
let n = 0;
const jr = (date: string, lines: [string, number, number][]): Journal => {
  n += 1;
  return { id: `t${n}`, series: "MJ", number: `MJ-${String(n)
    .padStart(4, "0")}`, origin: "manual", source: "manual", detail: "",
  entryDate: date, postingDate: date, period: date.slice(0, 7),
  originalPeriod: null, memo: `m${n}`, reason: null, preparedBy: null,
  signedBy: null, postedBy: null, reverses: null, reversedBy: null,
  ruleId: null, ruleVersion: null, total: L(0), rolledUp: false,
  lines: lines.map(([account, d, c], i) => ({ no: i + 1, account,
    debit: L(d), credit: L(c), department: null, note: "" })) };
};

// The demo's own chart (mode B has the cash account 1010).
const JOURNALS: Journal[] = [
  jr("2026-08-03", [["1010", 500_000_00, 0], ["2310", 0, 500_000_00]]),
  jr("2026-09-10", [["1010", 30_000_00, 0], ["4910", 0, 30_000_00]]),
  jr("2026-10-05", [["1010", 50_000_00, 0], ["4910", 0, 50_000_00]]),
  jr("2026-09-25", [["5010", 120_000_00, 0], ["2110", 0, 120_000_00]]),
  jr("2026-09-28", [["2110", 120_000_00, 0], ["1010", 0, 120_000_00]]),
  jr("2026-10-25", [["5010", 130_000_00, 0], ["2110", 0, 130_000_00]]),
  jr("2026-10-27", [["2110", 100_000_00, 0], ["1010", 0, 100_000_00]]),
];
const facts = factsOf("B");
const sj = journalsIn(JOURNALS);

const ctx = (period: string): Ctx => ({ say: (k, v) => say("en", k, v),
  lang: "en", acct: (c) => c, period, journals: sj, facts });

describe("statements on ledger journals", () => {
  it("balance, tie to the trial balance and to the cash accounts", () => {
    for (const p of ["2026-08", "2026-09", "2026-10", "2026-11"]) {
      const k = statementsChecks(sj, facts, p);
      expect([p, k.ok]).toEqual([p, true]);
    }
  });

  it("income statement, comparative and result", () => {
    const s = statementsIncome(sj, facts, "2026-10", true);
    expect(s.result).toBe(-80_000_00n);
    expect(s.priorResult).toBe(-90_000_00n);
  });

  it("balance sheet carries the result to date", () => {
    const b = statementsBalance(sj, facts, "2026-10", true);
    expect(b.resultToDate).toBe(-170_000_00n);
    expect(b.assets.total).toBe(b.liabilitiesAndEquity);
    expect(b.assets.priorTotal).toBe(b.priorLiabilitiesAndEquity);
  });

  it("cash flow closes at the cash account", () => {
    const c = statementsCash(sj, facts, "2026-10", true);
    expect(c.closing).toBe(c.accountsBalance);
    expect(c.closing).toBe(360_000_00n);
    expect(c.priorClosing).toBe(410_000_00n);
  });

  it("a month does not change after a later posting", () => {
    const later = journalsIn([...JOURNALS, jr("2026-11-03",
      [["1010", 5_00, 0], ["4910", 0, 5_00]])]);
    expect(statementsIncome(later, facts, "2026-10", true))
      .toEqual(statementsIncome(sj, facts, "2026-10", true));
    expect(statementsBalance(later, facts, "2026-10", true))
      .toEqual(statementsBalance(sj, facts, "2026-10", true));
  });
});

describe("the explain drawers add up to the figures", () => {
  it("every line with a working equals its figure", () => {
    const c = ctx("2026-10");
    const all = [
      incomeBuilt(c, statementsIncome(sj, facts, "2026-10", true)),
      balanceBuilt(c, statementsBalance(sj, facts, "2026-10", true)),
      cashBuilt(c, statementsCash(sj, facts, "2026-10", true))];
    let seen = 0;
    for (const b of all) {
      for (const l of [...b.lines, b.total, b.figure]) {
        if (l.why === undefined) continue;
        seen += 1;
        expect(contractProblems(l.why)).toEqual([]);
        const r = l.why.result.value;
        expect(r.kind === "money" ? r.fils : null).toBe(l.amount);
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});

describe("the supplier statement from payables", () => {
  it("runs a seeded supplier's bills and payment with a balance", () => {
    const docs = supplierDocs(PAYABLES_INITIAL, [], "sup-s1");
    expect(docs.length).toBeGreaterThan(0);
    const all = statementsSupplier(docs, "2099-12");
    const billed = docs.filter((d) => d.kind === "bill")
      .reduce((a, d) => a + d.amount, 0n);
    const paid = docs.filter((d) => d.kind === "payment")
      .reduce((a, d) => a + d.amount, 0n);
    expect(all.closing).toBe(billed - paid);
    let run = all.opening;
    for (const l of all.lines) {
      run += l.charge - l.relief;
      expect(l.running).toBe(run);
    }
  });
});

describe("the statements' words, rules and audit line", () => {
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("makes no claim and avoids the banned words", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/approv|audit|filed|filing|accepted|complian/i);
    expect(all).not.toMatch(/certif|keka|lawful/i);
    expect(say("en", "prepared", { month: "October 2026" }))
      .toMatch(/prepared from the ledger/);
  });

  const run = (o: Record<string, unknown> = {}): BooksDraftEvent => ({
    kind: "statements-run", period: "2026-10", statement: "income",
    output: "pdf", comparative: true, subject: null, by: "emp-1",
    on: "2026-10-27", ...o }) as BooksDraftEvent;

  it("refuses a bad month, statement, output or missing subject", () => {
    expect(whyNotStatements([], run())).toBeNull();
    expect(whyNotStatements([], run({ period: "2026-13" })))
      .toBe("bad-period");
    expect(whyNotStatements([], run({ statement: "x" })))
      .toBe("bad-statement");
    expect(whyNotStatements([], run({ output: "x" }))).toBe("bad-output");
    expect(whyNotStatements([], run({ statement: "account" })))
      .toBe("no-subject");
    expect(whyNotStatements([], run({ statement: "supplier",
      subject: "sup-s1" }))).toBeNull();
  });

  it("writes who, what and which month, never an amount", () => {
    let got = "";
    const make = ((_a: string, _b: string, _s: unknown, text: string) => {
      got = text;
      return { text } as never;
    }) as never;
    statementsAudit({ kind: "statements-run", period: "2026-10",
      statement: "balance", output: "csv", comparative: true,
      subject: null }, make, "Ahmad");
    expect(got).toMatch(/Ahmad produced the balance sheet for 2026-10/);
    expect(got).toMatch(/prepared from the ledger/);
    expect(got).not.toMatch(/\d{1,3}(,\d{3})|\.\d\d\b/);
  });

  it("has one area, books.statements, for HR and the GM only", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["books.statements"]);
    expect(AREAS[0]?.route).toEqual({ section: "books",
      rest: ["statements"] });
    expect(AREAS[0]?.roles).toEqual(["hr", "gm"]);
    expect(AREAS[0]?.noIt).toBe(true);
  });
});
