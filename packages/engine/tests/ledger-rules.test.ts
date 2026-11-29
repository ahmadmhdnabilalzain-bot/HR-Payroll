import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  BUILTIN_RULES,
  POSTING_TERMS,
  dryRun,
  evaluateRule,
  rollUp,
  ruleInForce,
  type AccountFacts,
  type PostingEventInput,
  type PostingGroup,
  type PostingRule,
  type PostingTerm,
} from "../src/ledger";

const PAY = BUILTIN_RULES.find((r) => r.id === "pay-run")!;
const SETTLE = BUILTIN_RULES.find((r) => r.id === "final-settlement")!;
const D1 = "11111111-1111-4111-8111-111111111111";
const D2 = "22222222-2222-4222-8222-222222222222";

const g = (department: string | null, headcount: number,
  terms: Partial<Record<PostingTerm, bigint>>): PostingGroup =>
  ({ department, headcount, terms });

/** The bank's headline run: gross 938,680.94, net 933,730.94. */
const HEADLINE: PostingEventInput = { event: "pay-run", groups: [
  g(D1, 40, { "earnings.basic": 600_000_00n,
    "earnings.housing-transport": 200_000_00n }),
  g(D2, 10, { "earnings.basic": 100_000_00n,
    "earnings.other-allowances": 38_680_94n }),
  g(null, 50, { "net.file": 908_430_94n, "net.held": 25_300_00n,
    "deduction.other": 4_950_00n }),
] };

const amounts = (r: ReturnType<typeof evaluateRule>) => {
  if (!r.ok) throw new Error(`${r.code} ${r.detail}`);
  return r.lines.map((l) => `${l.accountCode} ${l.departmentId ?? "-"} ` +
    `${l.debit}/${l.credit}`);
};

describe("evaluateRule on the pay run", () => {
  it("posts the headline run: gross 938,680.94, net 933,730.94", () => {
    const r = evaluateRule(PAY, HEADLINE);
    expect(r.ok && r.total).toBe(93_868_094n);
    expect(amounts(r)).toEqual([
      `5010 ${D1} 60000000/0`, `5010 ${D2} 10000000/0`,
      `5020 ${D1} 20000000/0`, `5030 ${D2} 3868094/0`,
      "2110 - 0/90843094", "2115 - 0/2530000", "2150 - 0/495000"]);
  });

  it("net = file + held; file + held + deductions = gross", () => {
    const r = evaluateRule(PAY, HEADLINE);
    if (!r.ok) throw new Error(r.code);
    const credit = (a: string) => r.lines.filter((l) => l.accountCode === a)
      .reduce((n, l) => n + l.credit, 0n);
    expect(credit("2110") + credit("2115")).toBe(93_373_094n);
  });

  it("leaves zero lines out", () => {
    const r = evaluateRule(PAY, HEADLINE);
    if (!r.ok) throw new Error(r.code);
    expect(r.lines.some((l) => l.accountCode === "5110")).toBe(false);
  });

  it("refuses what does not balance, and a negative term", () => {
    const off: PostingEventInput = { ...HEADLINE, groups: [
      ...HEADLINE.groups.slice(0, 2), g(null, 50, { "net.file": 1n })] };
    expect(evaluateRule(PAY, off)).toMatchObject({ ok: false,
      code: "UNBALANCED" });
    const neg = { ...HEADLINE, groups: [
      g(D1, 5, { "earnings.basic": -1n })] };
    expect(evaluateRule(PAY, neg)).toMatchObject({ ok: false,
      code: "NEGATIVE_TERM" });
  });

  it("refuses an event the rule is not for", () => {
    expect(evaluateRule(SETTLE, HEADLINE)).toMatchObject({ ok: false,
      code: "WRONG_EVENT" });
  });

  it("posts a settlement as three lines in the control accounts", () => {
    const r = evaluateRule(SETTLE, { event: "final-settlement", groups: [
      g(null, 1, { "settlement.gratuity": 12_000_00n,
        "settlement.leave": 3_000_00n, "settlement.net": 15_000_00n })] });
    expect(amounts(r)).toEqual(["5210 - 1200000/0", "5220 - 300000/0",
      "2110 - 0/1500000"]);
  });
});

describe("rollUp", () => {
  it("moves a group below three into the company, all terms at once",
    () => {
      const out = rollUp([g(D1, 2, { "earnings.basic": 5n,
        "earnings.overtime": 7n }), g(D2, 3, { "earnings.basic": 9n }),
      g(null, 4, { "net.file": 1n })]);
      expect(out.map((x) => x.department)).toEqual([D2, null]);
      expect(out[1]).toMatchObject({ headcount: 6, terms: {
        "earnings.basic": 5n, "earnings.overtime": 7n, "net.file": 1n } });
    });

  it("a department of two never shows its own line", () => {
    const e: PostingEventInput = { event: "pay-run", groups: [
      g(D1, 2, { "earnings.basic": 100n }),
      g(null, 2, { "net.file": 100n })] };
    expect(amounts(evaluateRule(PAY, e))).toEqual(["5010 - 100/0",
      "2110 - 0/100"]);
  });

  it("keeps the total whatever the sizes (property)", () => {
    fc.assert(fc.property(fc.array(fc.record({
      size: fc.integer({ min: 0, max: 6 }),
      amount: fc.bigInt({ min: 0n, max: 10n ** 12n }) }), { maxLength: 8 }),
    (rows) => {
      const groups = rows.map((r, i) => g(i === 0 ? null : `d${i}`,
        r.size, { "earnings.basic": r.amount }));
      const sum = (xs: PostingGroup[]) => xs.reduce((n, x) =>
        n + (x.terms["earnings.basic"] ?? 0n), 0n);
      expect(sum(rollUp(groups))).toBe(sum(groups));
    }));
  });
});

describe("evaluateRule is balanced or refuses (property)", () => {
  it("never returns a journal that does not balance", () => {
    fc.assert(fc.property(fc.record(Object.fromEntries(POSTING_TERMS.map(
      (t) => [t, fc.bigInt({ min: 0n, max: 10n ** 9n })])) as Record<
      PostingTerm, fc.Arbitrary<bigint>>), (terms) => {
      const r = evaluateRule(PAY, { event: "pay-run",
        groups: [g(null, 9, terms)] });
      if (r.ok) {
        const d = r.lines.reduce((n, l) => n + l.debit, 0n);
        const c = r.lines.reduce((n, l) => n + l.credit, 0n);
        expect(d).toBe(c);
      }
    }), { numRuns: 200 });
  });
});

describe("dryRun", () => {
  const accounts = new Map<string, AccountFacts>(
    ["5010", "5020", "5030", "5040", "5090", "5110", "2110", "2115",
      "1110", "1130", "2150"].map((c) => [c, { class: "pay-confidential",
      active: true }]));
  accounts.set("2140", { class: "normal", active: true });
  const sample = HEADLINE;

  it("passes the built-in rule", () => {
    expect(dryRun(PAY, accounts, sample)).toEqual([]);
  });

  it("refuses a pay term sent to a normal account", () => {
    const bad: PostingRule = { ...PAY, lines: PAY.lines.map((l) =>
      l.account === "2115" ? { ...l, account: "2010" } : l) };
    const more = new Map(accounts).set("2010", { class: "normal",
      active: true });
    expect(dryRun(bad, more, sample)).toEqual([{
      code: "PAY_ON_OPEN_ACCOUNT", detail: "2010 net.held" }]);
  });

  it("refuses an unknown or closed account", () => {
    const shut = new Map(accounts).set("5010", { class: "pay-confidential",
      active: false });
    shut.delete("2150");
    const codes = dryRun(PAY, shut, sample).map((i) => i.code);
    expect(codes).toEqual(["ACCOUNT_INACTIVE", "ACCOUNT_UNKNOWN"]);
  });

  it("refuses a rule that does not balance on the sample", () => {
    const bad: PostingRule = { ...PAY, lines: PAY.lines.filter((l) =>
      l.account !== "2115") };
    expect(dryRun(bad, accounts, sample).map((i) => i.code))
      .toContain("UNBALANCED");
  });
});

describe("ruleInForce", () => {
  const v = (version: number, effectiveFrom: string) =>
    ({ version, effectiveFrom });
  it("takes the highest version in effect on the date", () => {
    const rules = [v(1, "2026-01-01"), v(2, "2026-06-01"),
      v(3, "2026-12-01")];
    expect(ruleInForce(rules, "2026-05-31")).toEqual(v(1, "2026-01-01"));
    expect(ruleInForce(rules, "2026-06-01")).toEqual(v(2, "2026-06-01"));
    expect(ruleInForce(rules, "2025-12-31")).toBeNull();
  });
});
