import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  parseAed,
  type Fils,
} from "@payroll/engine";
import { buildParallelInput } from "../src/parallel/input";
import { compareEmployee, type TheirRow } from "../src/parallel/compare";
import { measure, notCompared } from "../src/parallel/rows";
import type { EmployeeRow } from "../src/people/employees";

const P = { year: 2026, month: 3 };

function emp(joined = "2020-01-01"): EmployeeRow {
  return { id: "00000000-0000-4000-8000-000000000e01",
    companyId: "c", number: "E1", fullName: "P One", fullNameAr: null,
    email: null, departmentId: null, managerId: null, jobTitle: "Clerk",
    nationality: "IN", workerClass: "expat-full-time", joiningDate: joined,
    lastWorkingDate: null, labourPersonId: null, emiratesIdNumber: null,
    salary: [{ code: "basic", label: "Basic", labelAr: null,
      amount: parseAed("4000.00"), sifBucket: "fixed" },
    { code: "housing", label: "Housing", labelAr: null,
      amount: parseAed("1500.00"), sifBucket: "housing" }],
    salaryVersion: 1, bank: null, bankVersion: 0, unreadable: [] };
}

function ours(e: EmployeeRow) {
  const b = buildParallelInput(e, P, 8, []);
  if (!b.ok) throw new Error(b.reason);
  return calculatePayslip(b.input, DEFAULT_PAYROLL_PACKS);
}

const theirs = (v: Record<string, string>): TheirRow => ({
  employeeNumber: "E1", values: Object.fromEntries(Object.entries(v)
    .map(([k, x]) => [k, parseAed(x) as Fils])) });

const cmp = (e: EmployeeRow, v: Record<string, string>, partial = false) =>
  compareEmployee(theirs(v), ours(e), { partialMonth: partial,
    toleranceFils: 1 });

const causeOf = (c: ReturnType<typeof cmp>, line: string) =>
  c.lines.find((l) => l.line === line)!;

describe("compareEmployee (real engine)", () => {
  it("full_month_matches", () => {
    const c = cmp(emp(), { basic: "4000.00", housing: "1500.00",
      gross: "5500.00", net: "5500.00" });
    expect(c.status).toBe("matched");
    expect(c.lines.map((l) => l.cause)).toEqual(["match", "match",
      "match", "match"]);
  });

  it("rounding_label", () => {
    const c = cmp(emp(), { housing: "1500.01", gross: "5500.01" });
    expect(causeOf(c, "housing").cause).toBe("rounding");
    expect(causeOf(c, "gross").cause).toBe("rounding");
    expect(c.status).toBe("differs");
    expect(measure(1, [c]).roundingOnly).toBe(1);
  });

  it("joiner_proration_possible", () => {
    const c = cmp(emp("2026-03-10"), { basic: "2933.33" }, true);
    const b = causeOf(c, "basic");
    expect(b.ours).toBe("2838.71");
    expect(b.cause).toBe("proration-convention");
    expect(b.certainty).toBe("possible");
    expect(b.rules).toContainEqual(expect.objectContaining({
      key: "prorationBasis", status: "convention" }));
  });

  it("overtime_not_recorded", () => {
    const c = cmp(emp(), { overtime: "300.00", gross: "5800.00" });
    expect(causeOf(c, "overtime").cause).toBe("input-not-recorded");
    expect(causeOf(c, "gross").cause).toBe("follows-from-lines");
  });

  it("unexplained_has_trace", () => {
    const h = causeOf(cmp(emp(), { housing: "1400.00" }), "housing");
    expect(h.cause).toBe("unexplained");
    expect(h.traceIds.length).toBeGreaterThan(0);
    expect(h.explanation.length).toBeGreaterThan(20);
    expect(h.diff).toBe("-100.00");
  });

  it("not compared: nationals and no salary", () => {
    const n = { ...emp(), workerClass: "uae-national" as const };
    expect(buildParallelInput(n, P, 8, [])).toEqual({ ok: false,
      reason: "NATIONAL_GPSSA_NOT_STORED" });
    expect(buildParallelInput({ ...emp(), salary: null }, P, 8, []))
      .toEqual({ ok: false, reason: "SALARY_NOT_SET" });
    expect(buildParallelInput(emp("2026-04-01"), P, 8, [])).toEqual({
      ok: false, reason: "NOT_IN_PERIOD" });
  });

  it("counts_property", () => {
    const kind = fc.constantFrom("match", "diff", "not");
    fc.assert(fc.property(fc.array(kind, { minLength: 1, maxLength: 30 }),
      fc.nat(5), (ks, missing) => {
        const cs = ks.map((k) => k === "not"
          ? notCompared("E1", null, "EMPLOYEE_NOT_FOUND")
          : cmp(emp(), k === "match" ? { gross: "5500.00" }
            : { gross: "5600.00" }));
        for (let i = 0; i < missing; i++) {
          cs.push(notCompared("M", null, "MISSING_FROM_FILE"));
        }
        const m = measure(ks.length, cs);
        expect(m.matched + m.differs).toBe(m.compared);
        expect(m.compared + m.notCompared).toBe(ks.length + missing);
        expect(m.matched).toBeLessThanOrEqual(m.compared);
      }), { numRuns: 100 });
  });
});
