import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  claimEventOf,
  dryRun,
  evaluateRule,
  EXPENSE_BUILTIN_RULES,
  EXPENSE_CLAIM_RULE,
  EXPENSE_GROUPS,
  EXPENSE_MAP_DEFS,
  EXPENSE_PAID_RULE,
  expenseClaimPosting,
  expensePaidEvent,
  groupOfCategory,
  isBillEvent,
  isExpenseGroup,
  paidEventOf,
  POSTING_EVENTS,
  resolveExpenseMap,
  SAMPLE_EXPENSE_EVENTS,
  withGroupAccounts,
  type AccountFacts,
} from "../src/index";

const ON = "2026-11-30";
const CHART = (JSON.parse(readFileSync(join(__dirname,
  "../../api/src/ledger/templates/accounts.json"), "utf8")) as
  { accounts: { code: string; class: string }[] }).accounts;
const ACCOUNTS = new Map<string, AccountFacts>(CHART.map((a) =>
  [a.code, { class: a.class, active: true }]));
const [CLAIM, PAID] = EXPENSE_BUILTIN_RULES as [typeof EXPENSE_CLAIM_RULE,
  typeof EXPENSE_PAID_RULE];

describe("the claim events", () => {
  it("are posting events, two of them bill-shaped", () => {
    for (const e of ["expense-claim", "expense-claim-void",
      "expense-paid"] as const) expect(POSTING_EVENTS).toContain(e);
    expect(isBillEvent("expense-claim")).toBe(true);
    expect(isBillEvent("expense-paid")).toBe(true);
    expect(isBillEvent("expense-claim-void")).toBe(false);
    expect(isBillEvent("pay-run")).toBe(false);
  });

  it("ship version 1 rules with the demo's lines and series", () => {
    expect(CLAIM).toMatchObject({ id: "expense-claim", version: 1,
      event: "expense-claim", series: "EX",
      effectiveFrom: "2000-01-01" });
    expect(PAID).toMatchObject({ id: "expense-paid", series: "EP",
      event: "expense-paid" });
    expect(CLAIM.lines).toEqual(EXPENSE_CLAIM_RULE.lines);
    expect(PAID.lines).toEqual(EXPENSE_PAID_RULE.lines);
  });

  it("post the same journal as the demo's rule, line for line", () => {
    const p = expenseClaimPosting([
      { category: "meals", net: 10000n, vat: 500n },
      { category: "taxi", net: 4250n, vat: 0n },
      { category: "mileage", net: 15000n, vat: 0n },
      { category: "made-up", net: 100n, vat: 0n }], ON);
    const demo = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
    const api = evaluateRule(CLAIM, claimEventOf(p));
    expect(api.ok).toBe(true);
    expect(api).toEqual(demo);
    if (!api.ok) return;
    expect(api.lines.map((l) => l.accountCode).sort()).toEqual(
      ["1415", "2130", "6260", "6630", "6640", "6690"]);
    expect(api.total).toBe(29850n);
  });

  it("repay 2130 to 1090, as the demo does", () => {
    const api = evaluateRule(PAID, paidEventOf(10500n));
    expect(api).toEqual(evaluateRule(EXPENSE_PAID_RULE,
      expensePaidEvent(10500n)));
    expect(api.ok && api.lines.map((l) => [l.accountCode, l.debit,
      l.credit])).toEqual([["2130", 10500n, 0n], ["1090", 0n, 10500n]]);
  });

  it("pass their dry run on a balanced sample", () => {
    for (const rule of [CLAIM, PAID]) {
      expect(dryRun(rule, ACCOUNTS, SAMPLE_EXPENSE_EVENTS[
        rule.event as "expense-claim" | "expense-paid"])).toEqual([]);
    }
  });

  it("refuse a claim event under the other rule", () => {
    const r = evaluateRule(CLAIM, paidEventOf(100n));
    expect(r).toMatchObject({ ok: false, code: "WRONG_EVENT" });
  });
});

describe("expense groups", () => {
  it("hold every shipped category exactly once", () => {
    const all = EXPENSE_GROUPS.flatMap((g) => g.categories);
    expect([...all].sort()).toEqual(EXPENSE_MAP_DEFS.map((d) => d.code)
      .sort());
    expect(new Set(all).size).toBe(all.length);
    expect(groupOfCategory("flights")).toBe("travel");
    expect(groupOfCategory("their-own")).toBeNull();
    expect(isExpenseGroup("vehicle")).toBe(true);
    expect(isExpenseGroup("nope")).toBe(false);
  });

  it("give no group an account of its own by default", () => {
    expect(withGroupAccounts({})).toEqual({});
  });

  it("move every category of a group, but not another group", () => {
    const o = withGroupAccounts({ travel: "6690" });
    for (const c of ["flights", "hotel", "taxi", "per-diem", "meals"]) {
      expect(resolveExpenseMap(c, ON, o).account).toBe("6690");
    }
    expect(resolveExpenseMap("fuel", ON, o).account).toBe("6210");
  });

  it("let a category's own override beat its group's account", () => {
    const o = withGroupAccounts({ travel: "6690" },
      { "map.hotel.account": "6620" });
    expect(resolveExpenseMap("hotel", ON, o).account).toBe("6620");
    expect(resolveExpenseMap("flights", ON, o).account).toBe("6690");
  });

  it("post a claim to the group's account", () => {
    const p = expenseClaimPosting([{ category: "flights", net: 20000n,
      vat: 1000n }], ON, withGroupAccounts({ travel: "6690" }));
    const r = evaluateRule(CLAIM, claimEventOf(p));
    expect(r.ok && r.lines.map((l) => l.accountCode)).toEqual(
      ["6690", "1415", "2130"]);
  });
});
