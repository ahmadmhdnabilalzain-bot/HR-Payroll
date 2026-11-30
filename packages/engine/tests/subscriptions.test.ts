import { describe, expect, it } from "vitest";
import {
  annualised, billPeriod, changeCharge, churnBp, monthlyOf, roundDiv,
  spreadRevenue,
} from "../src/subscriptions";

describe("subscription arithmetic", () => {
  it("rounds half up in whole fils", () => {
    expect(roundDiv(5, 2)).toBe(3);
    expect(roundDiv(4, 3)).toBe(1);
    expect(() => roundDiv(1, 0)).toThrow();
  });
  it("annualises each cycle exactly and rounds the month once", () => {
    expect(annualised(10_000, "monthly")).toBe(120_000);
    expect(annualised(30_000, "quarterly")).toBe(120_000);
    expect(annualised(120_000, "annual")).toBe(120_000);
    expect(monthlyOf(1_001, "annual")).toBe(83); // 1001/12 = 83.4
  });
  it("steps from the anchor so a 31st never drifts", () => {
    const a = billPeriod("2026-01-31", "monthly", 1000, 1, "2027-01-31");
    expect(a?.from).toBe("2026-02-28");
    expect(a?.to).toBe("2026-03-31");
  });
  it("cuts the last period at the term and charges its days", () => {
    const p = billPeriod("2026-01-01", "quarterly", 9_000, 1,
      "2026-05-01")!;
    expect(p.from).toBe("2026-04-01");
    expect(p.to).toBe("2026-05-01");
    expect(p.net).toBe(Math.floor((2 * 9_000 * 30 + 91) / 182));
    expect(billPeriod("2026-01-01", "monthly", 1, 12, "2026-12-31"))
      .toBeNull();
  });
  it("credits the unused days and charges the new plan's", () => {
    const c = changeCharge({ oldPrice: 30_000, newPrice: 60_000,
      from: "2026-01-01", to: "2026-02-01", on: "2026-01-17" });
    expect(c.unusedDays).toBe(15);
    expect(c.credit).toBe(14_516);
    expect(c.charge).toBe(29_032);
    expect(c.difference).toBe(14_516);
    const d = changeCharge({ oldPrice: 60_000, newPrice: 30_000,
      from: "2026-01-01", to: "2026-02-01", on: "2026-01-17" });
    expect(d.difference).toBe(-14_516);
  });
  it("spreads revenue over months and adds back exactly", () => {
    const parts = spreadRevenue(100_001, "2026-11-15", "2027-02-15");
    expect(parts.map((p) => p.month)).toEqual(["2026-11", "2026-12",
      "2027-01", "2027-02"]);
    expect(parts.reduce((a, p) => a + p.amount, 0)).toBe(100_001);
    expect(parts[0]!.date).toBe("2026-11-30");
    expect(parts[3]!.date).toBe("2027-02-14");
    expect(parts.reduce((a, p) => a + p.days, 0)).toBe(92);
  });
  it("a one-day service books on that day", () => {
    const p = spreadRevenue(7, "2026-12-31", "2027-01-01");
    expect(p).toEqual([{ month: "2026-12", date: "2026-12-31", days: 1,
      amount: 7 }]);
  });
  it("churn is lost over start, null with no start", () => {
    expect(churnBp(1, 8)).toBe(1250);
    expect(churnBp(0, 0)).toBeNull();
  });
});
