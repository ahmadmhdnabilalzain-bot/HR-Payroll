import { LIABILITY_NOTE } from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { DATASETS, type SlipRow } from "../src/reports/datasets";
import { nextRunOn, resolveFilters } from "../src/reports/next-run";

const f = (n: number): Fils => fils(BigInt(n));
const FEB = { year: 2026, month: 2 };
const MAR = { year: 2026, month: 3 };

function slip(o: Partial<SlipRow>): SlipRow {
  return { period: MAR, employeeId: "e1", employeeNumber: "E-1",
    employeeName: "One", department: "Ops", departmentId: "d1",
    runKind: "regular", status: "current", basic: f(400000),
    allowances: f(150000), oneOffs: f(0), gross: f(550000),
    net: f(550000), facts: { salaryVersion: 1, currentSalaryVersion: 1,
      joiner: false, leaver: false, unpaidLeaveDays: 0,
      currentUnpaidLeaveDays: 0, recurringBasic: f(0),
      recurringTotal: f(0), overrideCodes: [], oneOffCodes: [] }, ...o };
}

const filters = { periods: [MAR], asOf: "2026-03-31", departmentIds: null };
const rows = (slips: SlipRow[]) => ({ slips, liability: [], people: [],
  audit: [] });

describe("datasets", () => {
  it("register gives one row per payslip", () => {
    const out = DATASETS["payroll-register"].build(rows([slip({}),
      slip({ employeeId: "e2", gross: f(400000) })]), filters);
    expect(out.map((r) => r.gross)).toEqual(["5500.00", "4000.00"]);
  });

  it("cost by department sums current payslips", () => {
    const out = DATASETS["payroll-cost-by-department"].build(rows([
      slip({}), slip({ employeeId: "e2", gross: f(100000) }),
      slip({ employeeId: "e3", status: "superseded" })]), filters);
    expect(out).toEqual([{ period: "2026-03", department: "Ops",
      headcount: "2", gross: "6500.00", net: "11000.00",
      employerContributions: "not computed" }]);
  });

  it("variance shows a drop as a signed difference with causes", () => {
    const out = DATASETS["payroll-variance"].build(rows([
      slip({ period: FEB, gross: f(565000) }),
      slip({ gross: f(550000), facts: { ...slip({}).facts,
        salaryVersion: 2 } })]), filters);
    expect(out[0]!.difference).toBe("-150.00");
    expect(out[0]!.causes).toBe("SALARY_CHANGED");
  });

  it("liability keeps null for a refused employee", () => {
    const out = DATASETS["gratuity-liability"].build({ ...rows([]),
      liability: [{ employeeNumber: "E-1", employeeName: "One",
        joiningDate: "2019-01-01", basic: f(400000), gratuity: null,
        status: "refused", reason: "GCC" }] }, filters);
    expect(out[0]!.gratuity).toBeNull();
    expect(DATASETS["gratuity-liability"].info.notes).toEqual(
      [LIABILITY_NOTE]);
  });

  it("resolves closed months", () => {
    const a = resolveFilters({ periodMode: "last-closed-month" },
      "2026-03-05");
    expect(a.periods).toEqual([FEB]);
    const b = resolveFilters({ periodMode: "last-12-closed-months" },
      "2026-01-10");
    expect([b.periods[0], b.periods.at(-1)]).toEqual([
      { year: 2025, month: 1 }, { year: 2025, month: 12 }]);
    expect(() => resolveFilters({ periodMode: "fixed",
      fromPeriod: { year: 2024, month: 1 }, toPeriod: MAR }, "2026-03-05"))
      .toThrow(expect.objectContaining({ code: "REPORT_RANGE_TOO_LONG" }));
  });
});

describe("nextRunOn", () => {
  it("is strictly after the date", () => {
    expect(nextRunOn({ kind: "monthly", day: 28 }, "2026-02-28"))
      .toBe("2026-03-28");
    expect(nextRunOn({ kind: "monthly", day: 28 }, "2026-02-27"))
      .toBe("2026-02-28");
    expect(nextRunOn({ kind: "weekly", weekday: 1 }, "2026-03-02"))
      .toBe("2026-03-09");
  });
});
