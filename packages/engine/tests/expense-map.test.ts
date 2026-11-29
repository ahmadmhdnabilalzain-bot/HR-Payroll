import { readFileSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  checkBalanced,
  EMPLOYEE_EXPENSE_CASES,
  evaluateRule,
  EXPENSE_CLAIM_RULE,
  EXPENSE_MAP_DEFS,
  EXPENSE_MAP_PACKS,
  EXPENSE_PAID_RULE,
  expenseClaimPosting,
  expensePaidEvent,
  FALLBACK_ACCOUNT,
  isShippedCategory,
  mapChanges,
  NO_TAX_CODE,
  resolveExpenseMap,
  selectPack,
  validateExpenseMap,
  type MapAccountFacts,
  type MapContext,
} from "../src/index";

interface JsonAccount {
  code: string;
  type: string;
  class: string;
  modes: string[];
  profile: string | null;
}

const CHART = (JSON.parse(readFileSync(join(__dirname,
  "../../api/src/ledger/templates/accounts.json"), "utf8")) as
  { accounts: JsonAccount[] }).accounts;

const FACTS = new Map<string, MapAccountFacts>(CHART.map((a) =>
  [a.code, { type: a.type, class: a.class, active: true }]));
const CTX: MapContext = { accounts: FACTS,
  taxCodes: new Set(["SR", "ZR", "EX", "OOS", "UND", "RC", "IMP"]) };
const ON = "2026-11-29";
const PACK = selectPack(EXPENSE_MAP_PACKS, ON);

describe("the ae-expense-map rule pack", () => {
  it("has 23 categories, five flat keys each and one fallback", () => {
    expect(EXPENSE_MAP_DEFS).toHaveLength(23);
    expect(Object.keys(PACK.params)).toHaveLength(23 * 5 + 1);
    expect(PACK).toMatchObject({ id: "ae-expense-map",
      effectiveTo: null });
    expect(Object.isFrozen(PACK)).toBe(true);
  });

  it("labels every param a convention from our own design", () => {
    for (const [key, p] of Object.entries(PACK.params)) {
      expect(p.status, key).toBe("convention");
      expect(p.source?.note, key).toMatch(/^design choice, not law/);
      expect(p.value, key).not.toBeNull();
    }
  });

  it.each(EXPENSE_MAP_DEFS.map((d) => [d.code, d.account]))(
    "%s maps to account %s, an open expense that is not pay", (_c, code) => {
      const a = CHART.find((x) => x.code === code);
      expect(a, code).toBeDefined();
      expect([a!.type, a!.class, a!.profile]).toEqual(["expense",
        "normal", null]);
      expect(a!.modes).toEqual(["sub-ledger", "books"]);
    });

  it("starts every receipt on Not decided and the rated two on none", () => {
    const vat = (c: string) => resolveExpenseMap(c, ON).vat;
    const rated = EXPENSE_MAP_DEFS.filter((d) => d.kind !== "receipt")
      .map((d) => d.code).sort();
    expect(rated).toEqual(["mileage", "per-diem"]);
    for (const d of EXPENSE_MAP_DEFS) {
      expect(vat(d.code), d.code).toBe(rated.includes(d.code)
        ? NO_TAX_CODE : "UND");
    }
  });

  it("links three categories to a Decision 17 case and no others", () => {
    const linked = EXPENSE_MAP_DEFS.filter((d) => d.d17case !== "");
    expect(linked.map((d) => [d.code, d.d17case])).toEqual([
      ["taxi", "transport"], ["parking", "parking"],
      ["mobile-internet", "phone-internet"]]);
    const names = EMPLOYEE_EXPENSE_CASES.map((c) => c.case);
    for (const d of linked) expect(names).toContain(d.d17case);
  });

  it("seeds a receipt for every receipt category and none for rated", () => {
    for (const d of EXPENSE_MAP_DEFS) {
      expect(resolveExpenseMap(d.code, ON).receipt, d.code)
        .toBe(d.kind === "receipt");
    }
  });

  it("makes gov-fees and small-it ap-first and the rest claims", () => {
    const apFirst = EXPENSE_MAP_DEFS.filter((d) =>
      resolveExpenseMap(d.code, ON).route === "ap-first")
      .map((d) => d.code);
    expect(apFirst).toEqual(["gov-fees", "small-it"]);
  });
});

describe("resolving a category with the client's overrides", () => {
  it("changes one key and leaves the rest as shipped", () => {
    const base = resolveExpenseMap("meals", ON);
    const over = resolveExpenseMap("meals", ON, { "map.meals.vat": "SR" });
    expect(over).toMatchObject({ vat: "SR", account: base.account,
      receipt: base.receipt, origin: "override",
      overriddenKeys: ["map.meals.vat"] });
    expect(base.origin).toBe("default");
  });

  it("moves the account when the client sets one", () => {
    expect(resolveExpenseMap("meals", ON, { "map.meals.account": "6620" })
      .account).toBe("6620");
  });

  it("sends an unknown category to the fallback with a finding", () => {
    for (const code of ["team-lunch", "fallback", "Bad Code", "",
      "__proto__", "constructor"]) {
      const e = resolveExpenseMap(code, ON);
      expect(e, code).toMatchObject({ account: FALLBACK_ACCOUNT,
        vat: "UND", origin: "fallback", receipt: true, route: "claim" });
      expect(e.findings, code).toEqual([{ code: "CATEGORY_NOT_MAPPED",
        detail: code }]);
    }
    expect(isShippedCategory("team-lunch")).toBe(false);
  });

  it("moves the fallback when the client sets it", () => {
    expect(resolveExpenseMap("team-lunch", ON,
      { "map.fallback.account": "6670" }).account).toBe("6670");
  });

  it("maps a company's own category once its account is chosen", () => {
    const e = resolveExpenseMap("team-lunch", ON, {
      "map.team-lunch.account": "6530", "map.team-lunch.vat": "SR" });
    expect(e).toMatchObject({ account: "6530", vat: "SR",
      origin: "override", findings: [] });
  });

  it("throws on no date a pack covers, never on a category", () => {
    expect(() => resolveExpenseMap("meals", "1999-12-31")).toThrow();
    expect(() => resolveExpenseMap("???", ON)).not.toThrow();
  });
});

describe("validating the overrides before they are saved", () => {
  const codes = (o: Record<string, string | boolean | number>) =>
    validateExpenseMap(o, CTX).map((i) => i.code);

  it("accepts a clean change", () => {
    expect(codes({ "map.meals.account": "6620", "map.meals.vat": "SR",
      "map.meals.receipt": true, "map.meals.route": "ap-first",
      "map.taxi.d17case": "transport", "map.fallback.account": "6670" }))
      .toEqual([]);
  });

  it("refuses an account that is missing, closed, not expense or pay", () => {
    expect(codes({ "map.meals.account": "9999" }))
      .toEqual(["ACCOUNT_UNKNOWN"]);
    expect(codes({ "map.meals.account": "2130" }))
      .toEqual(["ACCOUNT_NOT_EXPENSE"]);
    expect(codes({ "map.meals.account": "5010" }))
      .toEqual(["ACCOUNT_PAY_CONFIDENTIAL"]);
    expect(codes({ "map.meals.account": "5230" }))
      .toEqual(["ACCOUNT_PAY_CONFIDENTIAL"]);
    expect(codes({ "map.fallback.account": "1415" }))
      .toEqual(["ACCOUNT_NOT_EXPENSE"]);
    const closed = new Map(FACTS).set("6620", { type: "expense",
      class: "normal", active: false });
    expect(validateExpenseMap({ "map.meals.account": "6620" },
      { ...CTX, accounts: closed }).map((i) => i.code))
      .toEqual(["ACCOUNT_INACTIVE"]);
  });

  it("refuses a tax code outside the table, and none on a receipt", () => {
    expect(codes({ "map.meals.vat": "XX" })).toEqual(["TAX_CODE_UNKNOWN"]);
    expect(codes({ "map.meals.vat": NO_TAX_CODE }))
      .toEqual(["NO_TAX_CODE_ON_RECEIPT"]);
    expect(codes({ "map.mileage.vat": "SR" }))
      .toEqual(["VAT_FIXED_BY_KIND"]);
    expect(codes({ "map.per-diem.vat": NO_TAX_CODE })).toEqual([]);
  });

  it("refuses an unknown key, route, case or value type", () => {
    expect(codes({ "map.meals.colour": "red" })).toEqual(["KEY_UNKNOWN"]);
    expect(codes({ "meals.account": "6640" })).toEqual(["KEY_UNKNOWN"]);
    expect(codes({ "map.meals.route": "post" }))
      .toEqual(["ROUTE_UNKNOWN"]);
    expect(codes({ "map.taxi.d17case": "free-lunch" }))
      .toEqual(["D17_CASE_UNKNOWN"]);
    expect(codes({ "map.taxi.d17case": "" })).toEqual([]);
    expect(codes({ "map.meals.receipt": "yes" })).toEqual(["VALUE_TYPE"]);
    expect(codes({ "map.meals.account": 6640 })).toEqual(["VALUE_TYPE"]);
  });

  it("lists every problem, not the first only", () => {
    expect(codes({ "map.meals.account": "9999", "map.meals.vat": "XX",
      "map.meals.route": "?" })).toHaveLength(3);
  });

  it("reports what changed between two override sets", () => {
    expect(mapChanges({ "map.meals.vat": "SR", "map.taxi.account": "6620" },
      { "map.meals.vat": "ZR", "map.fallback.account": "6670" })).toEqual([
      { key: "map.fallback.account", from: null, to: "6670" },
      { key: "map.meals.vat", from: "SR", to: "ZR" },
      { key: "map.taxi.account", from: "6620", to: null }]);
  });
});

const lg = (n: number): bigint => BigInt(n);

describe("the claim journal, through the engine's posting rules", () => {
  it("posts expense net, VAT held and the total owed to 2130", () => {
    const p = expenseClaimPosting([{ category: "meals", net: 10000n,
      vat: 500n }], ON);
    const r = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines.map((l) => [l.accountCode, l.debit, l.credit]))
      .toEqual([["6640", 10000n, 0n], ["1415", 500n, 0n],
        ["2130", 0n, 10500n]]);
    expect(r.lines[0]).toMatchObject({ taxCode: "UND", vatAmount: 500n });
    expect(r.total).toBe(10500n);
  });

  it("invents no VAT: no VAT entered, no 1415 line", () => {
    const p = expenseClaimPosting([{ category: "taxi", net: 4250n,
      vat: 0n }], ON);
    const r = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
    expect(r.ok && r.lines.map((l) => l.accountCode))
      .toEqual(["6630", "2130"]);
  });

  it("posts mileage and per diem as the expense and 2130 only", () => {
    for (const [category, account] of [["mileage", "6260"],
      ["per-diem", "6650"]] as const) {
      const p = expenseClaimPosting([{ category, net: 15000n, vat: 0n }],
        ON);
      const r = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
      expect(r.ok && r.lines.map((l) => l.accountCode))
        .toEqual([account, "2130"]);
      expect(p.findings).toEqual([]);
      expect(p.event.groups[0]!.taxCode).toBeNull();
    }
  });

  it("flags VAT entered on a rated kind, and keeps the amount", () => {
    const p = expenseClaimPosting([{ category: "mileage", net: 100n,
      vat: 5n }], ON);
    expect(p.findings).toEqual([{ code: "VAT_ON_RATED_KIND",
      detail: "mileage" }]);
  });

  it("puts an unknown category on the fallback, with a finding", () => {
    const p = expenseClaimPosting([{ category: "team-lunch", net: 900n,
      vat: 0n }], ON);
    const r = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
    expect(r.ok && r.lines[0]!.accountCode).toBe("6690");
    expect(p.findings.map((f) => f.code)).toEqual(["CATEGORY_NOT_MAPPED"]);
  });

  it("flags an account the chart has closed", () => {
    const p = expenseClaimPosting([{ category: "meals", net: 1n,
      vat: 0n }], ON, undefined, (a) => a !== "6640");
    expect(p.findings.map((f) => f.code)).toEqual(["ACCOUNT_NOT_OPEN"]);
  });

  it("refuses a negative amount", () => {
    expect(() => expenseClaimPosting([{ category: "meals", net: -1n,
      vat: 0n }], ON)).toThrow();
  });

  it("pays 2130 out to 1090, and the two journals clear 2130", () => {
    const p = expenseClaimPosting([{ category: "hotel", net: 80000n,
      vat: 4000n }], ON);
    const sign = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
    const paid = evaluateRule(EXPENSE_PAID_RULE, expensePaidEvent(84000n));
    expect(sign.ok && paid.ok).toBe(true);
    if (!sign.ok || !paid.ok) return;
    const net2130 = [...sign.lines, ...paid.lines]
      .filter((l) => l.accountCode === "2130")
      .reduce((n, l) => n + l.debit - l.credit, 0n);
    expect(net2130).toBe(0n);
    expect(paid.lines.map((l) => l.accountCode)).toEqual(["2130", "1090"]);
  });

  const category = fc.constantFrom(...EXPENSE_MAP_DEFS.map((d) => d.code),
    "team-lunch", "x");
  const line = fc.record({ category, net: fc.integer({ min: 0,
    max: 5_000_000 }).map(lg), vat: fc.integer({ min: 0, max: 250_000 })
    .map(lg) });

  it("balances for any claim, any categories, any amounts", () => {
    fc.assert(fc.property(fc.array(line, { minLength: 1, maxLength: 8 }),
      (lines) => {
        const total = lines.reduce((n, l) => n + l.net + l.vat, 0n);
        const p = expenseClaimPosting(lines, ON);
        const r = evaluateRule(EXPENSE_CLAIM_RULE, p.event);
        if (total === 0n) return r.ok === false;
        if (!r.ok) return false;
        const credit = r.lines.reduce((n, l) => n + l.credit, 0n);
        const vat1415 = r.lines.filter((l) => l.accountCode === "1415")
          .reduce((n, l) => n + l.debit, 0n);
        const vatIn = lines.reduce((n, l) => n + l.vat, 0n);
        checkBalanced(r.lines);
        return credit === total && r.total === total && vat1415 === vatIn;
      }), { numRuns: 200 });
  });

  it("repays exactly what was signed off, to the fil", () => {
    fc.assert(fc.property(fc.array(line, { minLength: 1, maxLength: 6 }),
      (lines) => {
        const total = lines.reduce((n, l) => n + l.net + l.vat, 0n);
        if (total === 0n) return true;
        const paid = evaluateRule(EXPENSE_PAID_RULE,
          expensePaidEvent(total));
        return paid.ok && paid.total === total;
      }), { numRuns: 100 });
  });
});
