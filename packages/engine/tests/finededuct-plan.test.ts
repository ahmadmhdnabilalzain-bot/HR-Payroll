import { describe, expect, it } from "vitest";
import { fils, type Fils } from "../src/money";
import { FINEDEDUCT_PACKS } from "../src/rules/finededuct-pack";
import {
  AR,
  EN,
  fineLineText,
  fineLimitsFor,
  monthlyFineLimit,
  planFineDeductions,
  resolveFineCap,
  spreadOverMonths,
  toDeductionRequests,
  type FineCap,
  type FineLimits,
  type PendingFine,
} from "../src/finededuct";

const F = (aed: number): Fils => fils(BigInt(aed) * 100n);
const ON = "2026-12-01";
const fine = (chargeId: string, remaining: number): PendingFine => ({
  chargeId, label: `Traffic fine ${chargeId}, 10 Nov`, remaining: F(remaining),
});
const AED = (n: bigint) => Number(n / 100n);

/** A company limit set wide so only net pay and the ceiling bite. */
const wide = (wage = 6000, other = 0): FineLimits => ({
  monthlyWage: F(wage), otherDeductions: F(other),
  cap: { kind: "bps", bps: 10000 }, overallCapBps: 5000, daysPerMonth: 30 });

describe("planFineDeductions", () => {
  it("takes a fine in full when net pay covers it", () => {
    const plan = planFineDeductions([fine("A", 500)], F(3000), wide());
    expect(AED(plan.total)).toBe(500);
    expect(plan.carriedTotal).toBe(0n);
    expect(fineLineText(plan.lines[0]!, "en")).toBe("Traffic fine A, 10 Nov");
    expect(plan.lines[0]!.chargeId).toBe("A");
  });

  it("takes only what net pay allows and says what is carried", () => {
    const plan = planFineDeductions([fine("A", 1500)], F(1000), wide());
    expect(AED(plan.total)).toBe(1000);
    expect(AED(plan.carriedTotal)).toBe(500);
    expect(fineLineText(plan.lines[0]!, "en")).toContain(
      "AED 1,000.00 of AED 1,500.00 taken");
    expect(fineLineText(plan.lines[0]!, "en")).toContain(
      "AED 500.00 carried to next month");
  });

  it("takes the oldest fine first and leaves later ones whole", () => {
    const plan = planFineDeductions([fine("A", 800), fine("B", 600)],
      F(1000), wide());
    expect(plan.lines.map((l) => AED(l.taken))).toEqual([800, 200]);
    expect(AED(plan.carriedTotal)).toBe(400);
  });

  it("takes nothing when there is no net pay, and no line is written", () => {
    const plan = planFineDeductions([fine("A", 100)], fils(-5000n), wide());
    expect(plan.lines).toHaveLength(0);
    expect(AED(plan.carriedTotal)).toBe(100);
  });
});

describe("planFineDeductions within the limits", () => {
  const limits = (cap: FineCap, wage = 6000, other = 0): FineLimits =>
    ({ ...wide(wage, other), cap });
  const pct = (bps: number): FineCap => ({ kind: "bps", bps });

  it("takes at most the company's monthly limit and carries the rest", () => {
    const plan = planFineDeductions([fine("A", 3000)], F(5000),
      limits(pct(500)));
    expect(AED(plan.total)).toBe(300);
    expect(AED(plan.carriedTotal)).toBe(2700);
    expect(fineLineText(plan.lines[0]!, "en")).toContain(
      "monthly fine limit AED 300.00");
  });

  it("takes days' wage when the company sets the limit in days", () => {
    const plan = planFineDeductions([fine("A", 3000)], F(5000),
      limits({ kind: "days", days: 5 }));
    expect(AED(plan.total)).toBe(1000);
    expect(AED(plan.carriedTotal)).toBe(2000);
  });

  it("never lets all deductions pass half the wage", () => {
    const plan = planFineDeductions([fine("A", 1000)], F(3200),
      limits({ kind: "days", days: 5 }, 6000, 2800));
    expect(AED(plan.total)).toBe(200);
    expect(AED(plan.carriedTotal)).toBe(800);
  });

  it("takes the oldest fine first within the limit", () => {
    const plan = planFineDeductions([fine("A", 200), fine("B", 200)],
      F(5000), limits(pct(500)));
    expect(plan.lines.map((l) => AED(l.taken))).toEqual([200, 100]);
  });

  it("deducts nothing when the wage is zero", () => {
    const plan = planFineDeductions([fine("A", 100)], F(500),
      limits(pct(500), 0));
    expect(plan.total).toBe(0n);
  });
});

describe("the company cap is required", () => {
  it("refuses to plan without a cap", () => {
    const bad = { ...wide(), cap: undefined } as unknown as FineLimits;
    expect(() => planFineDeductions([fine("A", 100)], F(500), bad))
      .toThrow(/supplied by the company/);
  });
  it("refuses a malformed cap", () => {
    const bad = { ...wide(), cap: { kind: "bps", bps: 0 } } as FineLimits;
    expect(() => monthlyFineLimit(bad)).toThrow(/supplied by the company/);
  });
  it("has no pack value for either reading of the limit", () => {
    const params = FINEDEDUCT_PACKS[0]!.params;
    for (const key of ["monthlyFineCapBps", "monthlyFineCapDays"]) {
      expect(params[key]!.status).toBe("unsourced");
      expect(params[key]!.value).toBeNull();
    }
  });
  it("throws unsourced when the company has not supplied a limit", () => {
    expect(() => resolveFineCap(ON)).toThrow(/unsourced/);
    expect(() => fineLimitsFor(ON, {}, { monthlyWage: F(100),
      otherDeductions: F(0) })).toThrow(/unsourced/);
  });
  it("takes the company's limit, days winning when both are given", () => {
    expect(resolveFineCap(ON, { monthlyFineCapBps: 500 }))
      .toEqual({ kind: "bps", bps: 500 });
    expect(resolveFineCap(ON, { monthlyFineCapBps: 500,
      monthlyFineCapDays: 5 })).toEqual({ kind: "days", days: 5 });
    const l = fineLimitsFor(ON, { monthlyFineCapBps: 500 },
      { monthlyWage: F(6000), otherDeductions: F(0) });
    expect(l.overallCapBps).toBe(5000);
    expect(AED(monthlyFineLimit(l))).toBe(300);
  });
});

describe("spreading over months", () => {
  it("spreads a charge at the monthly room and reports the leftover", () => {
    const r = spreadOverMonths(F(700), F(300), 12);
    expect(r.takes.map(AED)).toEqual([300, 300, 100]);
    expect(r.leftover).toBe(0n);
    const short = spreadOverMonths(F(700), F(300), 2);
    expect(AED(short.leftover)).toBe(100);
  });
  it("takes nothing in a month with no room", () => {
    const r = spreadOverMonths(F(700), F(0), 12);
    expect(r.takes).toEqual([]);
    expect(AED(r.leftover)).toBe(700);
  });
  it("refuses a silly month count", () => {
    expect(() => spreadOverMonths(F(1), F(1), 0)).toThrow(/1 to 120/);
  });
});

describe("wording and adapter", () => {
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) {
      expect(holes(AR[k]!)).toEqual(holes(EN[k]!));
    }
    for (const t of Object.values(AR)) expect(t).not.toMatch(/approv/i);
  });
  it("renders Arabic with the amounts filled in", () => {
    const plan = planFineDeductions([fine("A", 1500)], F(1000), wide());
    const text = fineLineText(plan.lines[0]!, "ar");
    expect(text).toContain("AED 1,000.00");
    expect(text).not.toContain("{");
  });
  it("hands the taken amounts to the deduction engine as violations", () => {
    const plan = planFineDeductions([fine("A", 800), fine("B", 600)],
      F(1000), wide());
    expect(toDeductionRequests(plan, true)).toEqual([
      { ref: "A", kind: "violation", amount: F(800), consentOnFile: true },
      { ref: "B", kind: "violation", amount: F(200), consentOnFile: true },
    ]);
  });
});
