import { describe, expect, it } from "vitest";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  fils,
  splitMidMonth,
  withMidMonthChange,
} from "../src";
import { fx } from "./payroll-fixture";

// fx(): June 2026 (30 days), basic 10,000.00, allowances 5,000.00.
const CH = { effective: "2026-06-16", newBasic: fils(1200000n),
  newAllowances: fils(600000n) };
const split = (c = CH, i = fx()) =>
  splitMidMonth(i, c, DEFAULT_PAYROLL_PACKS);

describe("mid-month salary change split", () => {
  it("a 30-day month, change on day 16: 15 days and 15 days", () => {
    const s = split();
    expect(s.daysInMonth).toBe(30);
    expect([s.old.days, s.new.days]).toEqual([15, 15]);
    expect(s.old.basic).toBe(500000n);
    expect(s.old.allowances).toBe(250000n);
    expect(s.new.basic).toBe(600000n);
    expect(s.new.allowances).toBe(300000n);
    expect(s.total).toBe(1650000n);
    expect(s.monthlyBefore).toBe(1500000n);
    expect(s.change).toBe(150000n);
  });
  it("shows both rates and the parts add to the total", () => {
    const s = split();
    expect(s.old.basicRate).toBe(1000000n);
    expect(s.new.basicRate).toBe(1200000n);
    expect(s.old.total + s.new.total).toBe(s.total);
    expect(s.basic + s.allowances).toBe(s.total);
  });
  it("rounds each part once, in fils", () => {
    const s = split({ ...CH, effective: "2026-06-11",
      newBasic: fils(1000001n) }); // 10 old days, 20 new days
    expect(s.old.days).toBe(10);
    expect(s.new.basic).toBe(666667n); // 1000001*20/30 = 666667.33
    expect(s.old.basic).toBe(333333n);
  });
  it("day 1 is all new; the last day is one new day", () => {
    expect(split({ ...CH, effective: "2026-06-01" }).old.days).toBe(0);
    expect(split({ ...CH, effective: "2026-06-01" }).total)
      .toBe(1800000n);
    expect(split({ ...CH, effective: "2026-06-30" }).new.days).toBe(1);
  });
  it("a cut gives a negative change", () => {
    const s = split({ ...CH, newBasic: fils(800000n) });
    expect(s.change < 0n).toBe(true);
  });
  it("a date outside the month is refused", () => {
    expect(() => split({ ...CH, effective: "2026-07-01" }))
      .toThrow(/inside the payslip month/);
    expect(() => split({ ...CH, effective: "2026-06-31" })).toThrow();
  });
  it("has a trace with the rules", () => {
    const s = split();
    expect(s.trace.map((l) => l.id)).toEqual(["mid.days", "mid.old",
      "mid.new", "mid.total"]);
    expect(s.trace[1]!.rules.map((r) => r.key))
      .toContain("roundingMode");
  });
  it("feeds the payslip: earnings equal the split", () => {
    const i = fx();
    const s = split();
    const out = withMidMonthChange(i, s);
    expect(out.employee.basicMonthly).toBe(s.basic);
    const sum = out.employee.allowances.reduce((n, a) => n + a.monthly,
      0n);
    expect(sum).toBe(s.allowances);
    const slip = calculatePayslip(out, DEFAULT_PAYROLL_PACKS).value;
    expect(slip.gross).toBe(s.total);
    const base = calculatePayslip(i, DEFAULT_PAYROLL_PACKS).value;
    expect(slip.gross - base.gross).toBe(s.change);
  });
  it("is the same for the same input (pure)", () => {
    expect(split()).toEqual(split());
  });
});
