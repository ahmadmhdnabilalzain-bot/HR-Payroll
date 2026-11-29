import { calculateGratuity, fils, GRATUITY_PACKS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  AS_OF,
  BENEFIT_CATALOGUE,
  buildDemoCompany,
  LOCKED_ITEMS,
  monthlyValue,
  packageOf,
  sliderResult,
} from "../src/index";

const c = buildDemoCompany();
const e = c.employees.find((x) => x.id === "emp-016")!;
const none = {};

describe("compensation slider", () => {
  it("no choice changes nothing", () => {
    const r = sliderResult(e, none, "allowances");
    expect(r.ctcAfter).toBe(r.ctcBefore);
    expect(r.basicAfter).toBe(r.basicBefore);
    expect(r.contract).toEqual([]);
  });

  it("cost to the company is held constant for every position", () => {
    for (const q of [1, 2, 5]) {
      for (const from of ["allowances", "basic"] as const) {
        const r = sliderResult(e, { "leave-extra": q, education: q % 4,
          "medical-tier": q % 3, "allowance-car": q % 5 }, from);
        if (!r.feasible) continue;
        expect(r.ctcAfter).toBe(r.ctcBefore);
        expect(r.benefits).toBe(r.traded);
      }
    }
  });

  it("taking from basic lowers the gratuity by the engine's difference",
    () => {
      const r = sliderResult(e, { education: 6 }, "basic");
      expect(r.basicAfter < r.basicBefore).toBe(true);
      const g = (basic: bigint) => calculateGratuity({
        joiningDate: e.joiningDate, lastWorkingDate: AS_OF,
        unpaidLeaveDays: 0, lastBasicMonthly: fils(basic),
        workerClass: e.workerClass }, GRATUITY_PACKS).value.amount;
      expect(r.gratuityNow.before).toBe(g(r.basicBefore));
      expect(r.gratuityNow.after).toBe(g(r.basicAfter));
      expect(r.gratuityNow.after! < r.gratuityNow.before!).toBe(true);
      expect(r.leaveDayAfter < r.leaveDayBefore).toBe(true);
    });

  it("taking from allowances first leaves basic and gratuity alone", () => {
    const own = packageOf(e);
    const small = { "allowance-car": 1 };
    const r = sliderResult(e, small, "allowances");
    if (own.allowances >= 20000n) {
      expect(r.basicAfter).toBe(r.basicBefore);
      expect(r.gratuityNow.after).toBe(r.gratuityNow.before);
    }
  });

  it("too much is refused with a reason", () => {
    const r = sliderResult({ ...e, basicMonthly: fils(100000n),
      allowances: [] }, { education: 6, "medical-tier": 2,
      "allowance-car": 5 }, "basic");
    expect(r.feasible).toBe(false);
    expect(r.reason).toMatch(/10 percent/);
    expect(r.basicAfter).toBe(r.basicBefore);
  });

  it("the packs are read, with their status and source", () => {
    const r = sliderResult(e, { education: 1 }, "basic");
    const basicOnly = r.rules.find((x) => x.key === "basicWageOnly")!;
    expect(basicOnly.status).toBe("official");
    expect(r.rules.some((x) => x.key === "restDayWageBase")).toBe(true);
  });

  it("a national has no labour-law gratuity, and says why", () => {
    const n = c.employees.find((x) => x.workerClass === "uae-national")!;
    const r = sliderResult(n, { education: 1 }, "basic");
    expect(r.gratuityNow.before).toBeNull();
    expect(r.gratuityNow.note).toMatch(/UAE nationals/);
  });

  it("statutory items are not in the catalogue", () => {
    expect(LOCKED_ITEMS.length).toBeGreaterThanOrEqual(3);
    expect(BENEFIT_CATALOGUE.some((b) => /statutory|notice|basic health/i
      .test(b.label))).toBe(false);
    expect(monthlyValue(e, BENEFIT_CATALOGUE[0]!, 0)).toBe(0n);
  });

  it("does not move the pay run", () => {
    sliderResult(e, { education: 3 }, "basic");
    expect(c.payRun.totals.net).toBe(93373094n);
  });
});
