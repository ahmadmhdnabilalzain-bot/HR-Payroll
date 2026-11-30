import { describe, expect, it } from "vitest";
import { D } from "@/server/money";
import { planFineDeductions, type PendingFine } from "./fine-deductions";

const fine = (chargeId: string, remaining: string): PendingFine => ({
  chargeId,
  label: `Traffic fine ${chargeId}, 10 Nov`,
  remaining: D(remaining),
});

describe("planFineDeductions", () => {
  it("takes a fine in full when net pay covers it", () => {
    const plan = planFineDeductions([fine("A", "500")], D("3000"));
    expect(plan.total.toString()).toBe("500");
    expect(plan.carriedTotal.toString()).toBe("0");
    expect(plan.lines[0].label).toBe("Traffic fine A, 10 Nov");
    expect(plan.lines[0].trafficChargeId).toBe("A");
  });

  it("takes only what net pay allows and says what is carried", () => {
    const plan = planFineDeductions([fine("A", "1500")], D("1000"));
    expect(plan.total.toString()).toBe("1000");
    expect(plan.carriedTotal.toString()).toBe("500");
    expect(plan.lines[0].label).toContain("AED 1000.00 of AED 1500.00 taken, AED 500.00 carried to next month");
  });

  it("takes the oldest fine first and leaves later ones whole", () => {
    const plan = planFineDeductions([fine("A", "800"), fine("B", "600")], D("1000"));
    expect(plan.lines.map((line) => line.amount.toString())).toEqual(["800", "200"]);
    expect(plan.carriedTotal.toString()).toBe("400");
  });

  it("takes nothing when there is no net pay, and no line is written", () => {
    const plan = planFineDeductions([fine("A", "100")], D("-50"));
    expect(plan.lines).toHaveLength(0);
    expect(plan.carriedTotal.toString()).toBe("100");
  });
});

describe("planFineDeductions within the Art 25 limits", () => {
  const limits = (over: Partial<{ wage: string; other: string; percent: string; days: string }> = {}) => ({
    monthlyWage: D(over.wage ?? "6000"),
    otherDeductions: D(over.other ?? "0"),
    capPercent: D(over.percent ?? "5"),
    capDays: over.days ? D(over.days) : null,
  });

  it("takes at most the monthly fine limit (default 5% of the wage) and carries the rest", () => {
    const plan = planFineDeductions([fine("A", "3000")], D("5000"), limits());
    expect(plan.total.toString()).toBe("300");
    expect(plan.carriedTotal.toString()).toBe("2700");
    expect(plan.lines[0].label).toContain("monthly fine limit AED 300.00");
  });

  it("takes 5 days' wage when the company sets the limit in days", () => {
    const plan = planFineDeductions([fine("A", "3000")], D("5000"), limits({ days: "5" }));
    expect(plan.total.toString()).toBe("1000");
    expect(plan.carriedTotal.toString()).toBe("2000");
  });

  it("never lets all deductions pass half the wage", () => {
    const plan = planFineDeductions([fine("A", "1000")], D("3200"), limits({ other: "2800", days: "5" }));
    expect(plan.total.toString()).toBe("200");
    expect(plan.carriedTotal.toString()).toBe("800");
  });

  it("takes the oldest fine first within the limit", () => {
    const plan = planFineDeductions([fine("A", "200"), fine("B", "200")], D("5000"), limits());
    expect(plan.lines.map((line) => line.amount.toString())).toEqual(["200", "100"]);
  });

  it("deducts nothing when the wage is zero", () => {
    expect(planFineDeductions([fine("A", "100")], D("500"), limits({ wage: "0" })).total.toString()).toBe("0");
  });
});
