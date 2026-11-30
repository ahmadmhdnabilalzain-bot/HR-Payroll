import { describe, expect, it } from "vitest";
import { D } from "@/server/money";
import { addMonths, capInstalments, instalmentDue, instalmentFor, projectedSchedule } from "./loan-schedule";

describe("instalmentFor", () => {
  it("rounds up to the fils so the loan clears in the agreed months", () => {
    expect(instalmentFor(10000, 3).toFixed(2)).toBe("3333.34");
    const rows = projectedSchedule(10000, instalmentFor(10000, 3), { year: 2026, month: 11 });
    expect(rows.map((r) => r.amount.toFixed(2))).toEqual(["3333.34", "3333.34", "3333.32"]);
    expect(rows[2].balanceAfter.toFixed(2)).toBe("0.00");
  });

  it("refuses zero amounts and too many instalments", () => {
    expect(() => instalmentFor(0, 3)).toThrow(/more than zero/);
    expect(() => instalmentFor(100, 61)).toThrow(/from 1 to 60/);
  });
});

describe("projectedSchedule", () => {
  it("runs over the year end", () => {
    const rows = projectedSchedule(1000, 400, { year: 2026, month: 11 });
    expect(rows.map((r) => `${r.year}-${r.month}:${r.amount.toFixed(2)}`)).toEqual(["2026-11:400.00", "2026-12:400.00", "2027-1:200.00"]);
  });
  it("is empty when nothing is owed", () => {
    expect(projectedSchedule(0, 400, { year: 2026, month: 1 })).toEqual([]);
  });
});

describe("instalmentDue", () => {
  const loan = { outstanding: 500, instalmentAmount: 400, startYear: 2026, startMonth: 11 };
  it("is nothing before the first month", () => {
    expect(instalmentDue(loan, 2026, 10).toFixed(2)).toBe("0.00");
  });
  it("is the instalment, or the balance when smaller", () => {
    expect(instalmentDue(loan, 2026, 11).toFixed(2)).toBe("400.00");
    expect(instalmentDue({ ...loan, outstanding: 150 }, 2027, 2).toFixed(2)).toBe("150.00");
  });
});

describe("capInstalments", () => {
  it("withholds oldest first and never more than the pay allows", () => {
    const capped = capInstalments([{ amount: D(300) }, { amount: D(300) }], 450);
    expect(capped.map((c) => c.amount.toFixed(2))).toEqual(["300.00", "150.00"]);
    expect(capInstalments([{ amount: D(300) }], 0)[0].amount.toFixed(2)).toBe("0.00");
  });
});

describe("addMonths", () => {
  it("moves across years", () => {
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});
