import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  calculateRunPayslip,
  NATIONAL_PENSION_LINE_ID,
  NATIONAL_PENSION_NOT_COMPUTED,
} from "../src/payroll/run-payslip";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
} from "../src/payroll/payslip";
import { dates, fx, gpssaInput, nationalFx } from "./payroll-fixture";

/** A national as the pay run sends one: no pension input. */
const national = (patch: Parameters<typeof nationalFx>[0] = {}) =>
  nationalFx({ ...patch, employee: { ...patch.employee, gpssa: null } });

/** The pay-run entry point: expats as before, nationals without pension. */
describe("calculateRunPayslip", () => {
  it("is calculatePayslip for an expat", () => {
    const input = fx({ absences: dates("2026-06", 2, 3)
      .map((date) => ({ date, kind: "unpaid" as const })) });
    expect(calculateRunPayslip(input)).toEqual(
      calculatePayslip(input, DEFAULT_PAYROLL_PACKS));
  });

  it("gives a national the same earnings and no pension", () => {
    const input = national({ overtime: [{ date: "2026-06-03",
      minutes: 90, nightMinutes: 0 }] });
    const r = calculateRunPayslip(input);
    const expat = calculatePayslip({ ...input, employee: {
      ...input.employee, workerClass: "expat-full-time" } },
    DEFAULT_PAYROLL_PACKS);
    expect(r.value.gross).toBe(expat.value.gross);
    expect(r.value.earnings).toEqual(expat.value.earnings);
    expect(r.value.deductions).toEqual([]);
    expect(r.value.net).toBe(r.value.gross);
    expect(r.value.employerCost).toBe(fils(0n));
    expect(r.value.notComputed[0]).toBe(NATIONAL_PENSION_NOT_COMPUTED);
    const line = r.trace.find((l) => l.id === NATIONAL_PENSION_LINE_ID);
    expect(line?.result).toBe("not computed");
    expect(r.trace.find((l) => l.id === "employer.total")?.result)
      .toBe("not computed");
  });

  it("caps a national's loan like any worker's", () => {
    const input = national({ loans: [{ ref: "LN-1",
      instalment: fils(600000n), balance: fils(2400000n),
      consentOnFile: true }] });
    const r = calculateRunPayslip(input);
    expect(r.value.totalDeductions > 0n).toBe(true);
    expect(r.value.net).toBe(fils(r.value.gross - r.value.totalDeductions));
  });

  it("is deterministic: the same input twice gives equal output", () => {
    const input = national();
    expect(calculateRunPayslip(input)).toEqual(calculateRunPayslip(input));
  });

  it("still refuses an expat with GPSSA input", () => {
    const input = fx({ employee: { gpssa: gpssaInput() } });
    expect(() => calculateRunPayslip(input)).toThrow();
  });
});
