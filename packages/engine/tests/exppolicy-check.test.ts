import { describe, expect, it } from "vitest";
import { exppolicyCheck, exppolicyRuleFor, fils,
  type ExppolicyClaim, type ExppolicyRule } from "../src/index";

const F = (n: number) => fils(BigInt(n));
const rule = (o: Partial<ExppolicyRule> = {}): ExppolicyRule => ({
  category: "taxi", grade: null, perItemMax: F(10000), monthlyMax: F(30000),
  receiptAbove: F(5000), overLimit: "flag", ...o });
const claim = (lines: ExppolicyClaim["lines"], grade: number | null = 5)
  : ExppolicyClaim => ({ id: "c1", employeeId: "e1", grade, lines });
const line = (id: string, amount: number, o: object = {}) => ({ id,
  category: "taxi", date: "2026-10-10", amount: F(amount), receipt: true,
  ...o });

describe("exppolicyRuleFor", () => {
  it("prefers the grade's own rule, else all grades, else none", () => {
    const rules = [rule(), rule({ grade: 7, perItemMax: F(20000) })];
    expect(exppolicyRuleFor(rules, "taxi", 7)?.perItemMax).toBe(F(20000));
    expect(exppolicyRuleFor(rules, "taxi", 5)?.perItemMax).toBe(F(10000));
    expect(exppolicyRuleFor(rules, "meals", 5)).toBeNull();
  });
});

describe("exppolicyCheck", () => {
  it("passes a claim inside every limit", () => {
    const r = exppolicyCheck(claim([line("a", 4000)]), [], [rule()]);
    expect(r.breaches).toEqual([]);
    expect(r.blocked).toBe(false);
  });
  it("flags an item over the limit with the working in fils", () => {
    const r = exppolicyCheck(claim([line("a", 12000)]), [], [rule()]);
    const b = r.breaches.find((x) => x.code === "OVER_ITEM_LIMIT")!;
    expect(b.working.limit).toBe(F(10000));
    expect(b.working.over).toBe(F(2000));
    expect(b.action).toBe("flag");
  });
  it("an amount equal to the limit is not over", () => {
    const r = exppolicyCheck(claim([line("a", 10000)]), [], [rule()]);
    expect(r.breaches.map((b) => b.code)).toEqual([]);
  });
  it("blocks when the rule says block", () => {
    const r = exppolicyCheck(claim([line("a", 12000)]), [],
      [rule({ overLimit: "block" })]);
    expect(r.blocked).toBe(true);
  });
  it("counts history of the month, not another month or person", () => {
    const hist = [
      { claimId: "old", lineId: "x", employeeId: "e1", category: "taxi",
        date: "2026-10-02", amount: F(25000) },
      { claimId: "old2", lineId: "y", employeeId: "e1", category: "taxi",
        date: "2026-09-02", amount: F(90000) },
      { claimId: "old3", lineId: "z", employeeId: "e2", category: "taxi",
        date: "2026-10-03", amount: F(90000) }];
    const r = exppolicyCheck(claim([line("a", 6000)]), hist, [rule()]);
    const m = r.breaches.find((x) => x.code === "OVER_MONTH_LIMIT")!;
    expect(m.working.before).toBe(F(25000));
    expect(m.working.total).toBe(F(31000));
    expect(m.working.over).toBe(F(1000));
    expect(m.working.month).toBe("2026-10");
  });
  it("ignores its own claim in the history", () => {
    const hist = [{ claimId: "c1", lineId: "a", employeeId: "e1",
      category: "taxi", date: "2026-10-10", amount: F(8000) }];
    const r = exppolicyCheck(claim([line("a", 8000)]), hist, [rule()]);
    expect(r.breaches).toEqual([]);
  });
  it("needs a receipt above the amount", () => {
    const r = exppolicyCheck(claim([line("a", 6000, { receipt: false }),
      line("b", 5000, { receipt: false, date: "2026-10-11" })]), [],
    [rule()]);
    expect(r.breaches.filter((b) => b.code === "RECEIPT_MISSING")
      .map((b) => b.lineId)).toEqual(["a"]);
  });
  it("suspects a duplicate in history or inside the claim", () => {
    const hist = [{ claimId: "old", lineId: "x", employeeId: "e1",
      category: "taxi", date: "2026-10-10", amount: F(4000) }];
    const r = exppolicyCheck(claim([line("a", 4000),
      line("b", 3000), line("c", 3000)]), hist, [rule()]);
    expect(r.breaches.filter((b) => b.code === "DUPLICATE_SUSPECT")
      .map((b) => b.lineId).sort()).toEqual(["a", "c"]);
  });
  it("uses the grade's own limit", () => {
    const rules = [rule(), rule({ grade: 9, perItemMax: F(50000),
      monthlyMax: null })];
    expect(exppolicyCheck(claim([line("a", 12000)], 9), [], rules)
      .breaches).toEqual([]);
    expect(exppolicyCheck(claim([line("a", 12000)], 4), [], rules)
      .breaches).toHaveLength(1);
  });
  it("has no limit check for a category without a rule", () => {
    const r = exppolicyCheck(claim([line("a", 99999,
      { category: "x" })]), [], [rule()]);
    expect(r.breaches).toEqual([]);
  });
});
