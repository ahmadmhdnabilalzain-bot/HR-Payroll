import { describe, expect, it } from "vitest";
import {
  applyIbanFix,
  buildDemoCompany,
  buildStatement,
  canSignOff,
  expectedItems,
  fakeIban,
  headlineTotals,
  OCT_CASES,
  reconcile,
  type DemoCompany,
  type LearnedRule,
  type ReconPeriod,
  type Resolution,
} from "../src/index";

const base = buildDemoCompany();
const RULE: LearnedRule = { id: "r1", label: "x", klass: "bank-only",
  direction: "debit", includes: "ACCOUNT MAINTENANCE FEE", maxFils: null,
  resolve: "bank-charge", by: "emp-028", on: "2026-09-30" };

function run(c: DemoCompany, period: ReconPeriod,
  resolutions: Record<string, Resolution> = {},
  rules: LearnedRule[] = [RULE], manual: Record<string, string> = {}) {
  return reconcile({ expected: expectedItems(c, period),
    statement: buildStatement(c, period), resolutions, manual, rules });
}
const done = (kind: Resolution["kind"] = "carry"): Resolution =>
  ({ kind, by: "emp-028", role: "hr", on: "2026-10-31" });

describe("headline numbers are untouched", () => {
  it("file 908,430.94, held 25,300.00, net 933,730.94", () => {
    const h = headlineTotals(base);
    expect([h.sifTotal, h.heldNet, h.net])
      .toEqual([90843094n, 2530000n, 93373094n]);
    expect(expectedItems(base, "2026-10")[0]!.amount).toBe(90843094n);
  });
});

describe("the October statement", () => {
  const r = run(base, "2026-10");
  it("is deterministic and ties to the file debit", () => {
    expect(buildStatement(base, "2026-10"))
      .toEqual(buildStatement(base, "2026-10"));
    expect(r.fileCheck).toEqual({ expected: 90843094n, bank: 90843094n,
      difference: 0n });
  });
  it("sorts each planted case into its class", () => {
    const by = (k: string) => r.exceptions.filter((e) => e.klass === k);
    expect(by("difference").map((e) => e.difference)).toEqual([500n]);
    expect(by("returned")).toHaveLength(1);
    expect(by("duplicate")).toHaveLength(1);
    expect(by("payroll-only")).toHaveLength(1);
    expect(by("bank-only")).toHaveLength(3);
    for (const e of r.exceptions) expect(e.draft.length).toBeGreaterThan(20);
  });
  it("the planted people are all in the file", () => {
    const ids = expectedItems(base, "2026-10").map((x) => x.employeeId);
    for (const id of Object.values(OCT_CASES)) expect(ids).toContain(id);
  });
  it("a learned rule settles a recurring bank charge by itself", () => {
    expect(r.counts.auto).toBe(1);
    const fee = r.exceptions.find((e) =>
      e.title === "ACCOUNT MAINTENANCE FEE");
    expect(fee?.resolution?.auto).toBe("r1");
    expect(run(base, "2026-10", {}, []).counts.auto).toBe(0);
  });
  it("totals tie out: difference = explained + unexplained", () => {
    const t = r.totals;
    expect(t.difference).toBe(t.explained + t.unexplained);
    const sum = r.exceptions.reduce((n, e) => n + e.difference, 0n);
    expect(t.difference).toBe(sum);
    expect(t.unexplained).not.toBe(0n);
  });
  it("reaches difference 0.00 only when every exception is resolved",
    () => {
      const res: Record<string, Resolution> = {};
      const open = r.exceptions.filter((e) => e.resolution === null);
      let last = r.totals.unexplained;
      for (const e of open) {
        expect(canSignOff(run(base, "2026-10", res))).toBe(false);
        res[e.id] = done();
        const now = run(base, "2026-10", res).totals.unexplained;
        expect(now).toBe(last - e.difference);
        last = now;
      }
      const end = run(base, "2026-10", res);
      expect(end.totals.unexplained).toBe(0n);
      expect(end.counts.open).toBe(0);
      expect(canSignOff(end)).toBe(true);
    });
  it("manual steps drop from every line to the open exceptions", () => {
    expect(r.manual.before).toBe(buildStatement(base, "2026-10").lines.length);
    expect(r.manual.after).toBe(r.counts.open + 1);
    expect(r.manual.after).toBeLessThan(r.manual.before / 4);
  });
  it("a hand match turns a bank-only line into a match", () => {
    const pro = r.exceptions.find((e) => e.title.includes("PRO SERVICES"))!;
    const gone = run(base, "2026-10", {}, [RULE],
      { [pro.lineIds[0]!]: "exp:sal:emp-021" });
    expect(gone.exceptions.some((e) => e.id === pro.id)).toBe(false);
    expect(gone.exceptions.some((e) => e.klass === "difference" &&
      e.itemId === "exp:sal:emp-021")).toBe(true);
  });
});

describe("September is closed and clean", () => {
  it("has one fee, settled by the rule, and a matching file", () => {
    const r = run(base, "2026-09");
    expect(r.fileCheck?.difference).toBe(0n);
    expect(r.counts.open).toBe(0);
    expect(r.totals.unexplained).toBe(0n);
  });
});

describe("the statement follows the salary file when an IBAN is fixed", () => {
  const fix = (c: DemoCompany, id: string, iban: string): DemoCompany => {
    const x = applyIbanFix(c, id, iban);
    if (!x.ok) throw new Error(x.reason);
    return x.demo;
  };
  const fixed23 = fix(base, "emp-023", fakeIban(23).value);
  const fixed27 = fix(base, "emp-027", fakeIban(27).value);
  it("ties out in all three states with the same exceptions", () => {
    for (const c of [base, fixed23, fixed27]) {
      const r = run(c, "2026-10");
      expect(r.fileCheck?.difference).toBe(0n);
      expect(r.fileCheck?.expected).toBe(c.sif.total);
      expect(r.counts.exceptions).toBe(7);
      expect(r.totals.difference).toBe(
        r.exceptions.reduce((n, e) => n + e.difference, 0n));
    }
    expect(run(fixed23, "2026-10").fileCheck?.expected).toBe(93373094n);
  });
  it("held pay is never an exception", () => {
    const r = run(base, "2026-10");
    expect(r.exceptions.some((e) => e.itemId === "exp:sal:emp-023"))
      .toBe(false);
  });
});
