import fc from "fast-check";
import {
  PAY_TRACE_RESULT,
  SERVICE_UNPAID_LEAVE_NOT_ENTERED,
  type PayRunEntry,
} from "@payroll/contract";
import {
  calculateSettlement,
  EngineError,
  fils,
  GRATUITY_PACKS,
  UAE_NATIONAL_REASON,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  computePayRun,
  type RunSnapshot,
  type SnapshotEmployee,
} from "../src/payroll/compute";
import { entryOverRecords } from "../src/payroll/compute";
import { EMPTY_INPUTS } from "../src/payroll/run-types";

/** Run-level and per-person problems together. */
const everyProblem = (o: { problems: unknown[]; uncomputed: unknown[] }) =>
  [...o.problems, ...o.uncomputed] as any[];

const E1 = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";
const MARCH = { year: 2026, month: 3 };

function emp(over: Partial<SnapshotEmployee> = {}): SnapshotEmployee {
  return {
    employeeId: E1, name: "Asha", joiningDate: "2019-01-01",
    lastWorkingDate: null, workerClass: "expat-full-time",
    salaryVersion: 1, unpaidLeaveDays: 0,
    bank: { routingCode: "803320101", iban: "AE070331234567890123456" },
    labourPersonId: "00000000000001",
    components: [
      { code: "basic", label: "Basic", amount: fils(400000n),
        sifBucket: "fixed" },
      { code: "housing", label: "Housing", amount: fils(150000n),
        sifBucket: "housing" }],
    ...over,
  };
}

const snap = (employees: SnapshotEmployee[],
  entries: PayRunEntry[] = []): RunSnapshot =>
  ({ period: MARCH, employees, entries, reimbursements: [] });

const both = [{ code: "basic", amount: "3000.00" },
  { code: "housing", amount: "1000.00" }];

describe("computePayRun", () => {
  it("compute_full_month", () => {
    const out = computePayRun(snap([emp()]));
    expect(everyProblem(out)).toEqual([]);
    expect(out.gross).toBe(550000n);
    const p = out.payslips[0]!;
    expect(p.lines.map((l) => [l.code, l.amount, l.kind])).toEqual([
      ["basic", 400000n, "recurring"], ["housing", 150000n, "recurring"]]);
    expect(p.gross).toBe(550000n);
    expect(p.net).toBe(550000n);
    expect(p.totalDeductions).toBe(0n);
    expect(p.trace.map((t) => t.id)).toEqual(expect.arrayContaining([
      "earn.basic", "earn.allowance#housing", "earn.gross", "pay.net"]));
    const basic = p.trace.find((t) => t.id === "earn.basic")!;
    expect(basic.result).toBe("400000");
    expect(basic.rules.length).toBeGreaterThan(0);
    expect(PAY_TRACE_RESULT.safeParse(basic.result).success).toBe(true);
    expect(p.notComputed).toEqual(expect.arrayContaining([
      "personal income tax: n/a (no rule in the rule packs)"]));
    // No "no timesheet" wording or state: time comes from attendance.
    expect(p.notComputed.join(" ")).not.toMatch(/timesheet/i);
    expect(p.notComputed).not.toContain("proration for partial months");
    expect(p.settlement).toBeNull();
    expect(p.held).toBeNull();
  });

  it("compute_joiner_is_prorated_by_the_engine", () => {
    const out = computePayRun(snap([emp({ joiningDate: "2026-03-10" })]));
    expect(everyProblem(out)).toEqual([]);
    // 22 of 31 days: 4,000.00 and 1,500.00, rounded once per line.
    expect(out.payslips[0]!.lines.map((l) => l.amount)).toEqual([
      283871n, 106452n]);
    expect(out.gross).toBe(390323n);
  });

  it("compute_unpaid_leave_is_deducted", () => {
    const days = ["2026-03-10", "2026-03-11", "2026-03-12"];
    const out = computePayRun(snap([emp({ unpaidLeaveDays: 3,
      inputs: { ...EMPTY_INPUTS, absences: days.map((date) => ({ date,
        kind: "unpaid" as const })) } })]));
    expect(everyProblem(out)).toEqual([]);
    expect(out.payslips[0]!.unpaidDays).toBe(3);
    // 56 of 62 half-days are paid.
    expect(out.payslips[0]!.lines.map((l) => l.amount)).toEqual([
      361290n, 135484n]);
  });

  it("typed monthly amounts are refused: the run computes them", () => {
    const out = computePayRun(snap([emp()], [{ employeeId: E1,
      componentOverrides: both }]));
    expect(out.payslips).toEqual([]);
    expect(everyProblem(out)).toEqual([{ employeeId: E1,
      code: "VALIDATION_FAILED", missing: ["componentOverrides"] }]);
  });

  it("one-offs follow recurring lines and add to gross", () => {
    const out = computePayRun(snap([emp()], [{ employeeId: E1,
      oneOffs: [{ code: "bonus", label: "Bonus", amount: "100.00",
        sifBucket: "otherAllowances" }] }]));
    const p = out.payslips[0]!;
    expect(p.lines.at(-1)).toMatchObject({ code: "bonus", kind: "one-off",
      amount: 10000n });
    expect(p.trace.find((t) => t.id === "pay.bonus")?.formula)
      .toBe("entered one-off amount");
    expect(out.gross).toBe(560000n);
    expect(p.net).toBe(560000n);
  });

  it("lists every problem: no salary, bad codes, duplicates, outsiders",
    () => {
      const out = computePayRun(snap([emp(), emp({ employeeId: E2,
        components: [] })], [
        { employeeId: E1, componentOverrides: [{ code: "nope",
          amount: "1.00" }] },
        { employeeId: E1 },
        { employeeId: "00000000-0000-4000-8000-0000000000ff" }]));
      expect(everyProblem(out)).toEqual(expect.arrayContaining([
        { employeeId: E2, code: "SALARY_MISSING", missing: ["salary"] },
        { employeeId: E1, code: "VALIDATION_FAILED",
          missing: ["componentOverrides"] },
        { employeeId: E1, code: "VALIDATION_FAILED",
          missing: ["duplicate entry"] },
        { employeeId: "00000000-0000-4000-8000-0000000000ff",
          code: "EMPLOYEE_NOT_IN_PERIOD", missing: [] }]));
    });

  it("a code twice in one entry is a problem, not a silent pick", () => {
    const out = computePayRun(snap([emp()], [{ employeeId: E1,
      oneOffs: [
        { code: "bonus", label: "B", amount: "1.00",
          sifBucket: "otherAllowances" },
        { code: "bonus", label: "B", amount: "1.00",
          sifBucket: "otherAllowances" }] }]));
    expect(out.payslips).toEqual([]);
    expect(everyProblem(out)).toEqual([{ employeeId: E1,
      code: "VALIDATION_FAILED", missing: ["bonus"] }]);
  });

  it("a run gross above the wire cap is a problem", () => {
    const big = (id: string) => emp({ employeeId: id, components: [
      { code: "basic", label: "B", amount: fils(60_000_000_000n),
        sifBucket: "fixed" }] });
    const out = computePayRun(snap([big(E1), big(E2)]));
    expect(out.payslips).toEqual([]);
    expect(everyProblem(out)).toEqual([{ employeeId: E2,
      code: "VALIDATION_FAILED", missing: ["runGross"] }]);
  });

  it("people outside the period are not paid", () => {
    const out = computePayRun(snap([emp({ lastWorkingDate: "2026-02-28" }),
      emp({ employeeId: E2, joiningDate: "2026-04-01" })]));
    expect(out.payslips).toEqual([]);
    expect(everyProblem(out)).toEqual([]);
  });

  const leaver = (over: Partial<SnapshotEmployee> = {}) =>
    emp({ lastWorkingDate: "2026-03-31", ...over });
  const inputs = { unusedLeaveDays: 0, serviceUnpaidLeaveDays: 0 };
  const direct = (over: { basic?: bigint; unpaid?: number;
    lwd?: string } = {}) => calculateSettlement({ gratuity: {
    joiningDate: "2019-01-01", lastWorkingDate: over.lwd ?? "2026-03-31",
    unpaidLeaveDays: over.unpaid ?? 0,
    lastBasicMonthly: fils(over.basic ?? 400000n),
    workerClass: "expat-full-time" }, unusedLeaveDays: 0 }, GRATUITY_PACKS);

  it("compute_leaver_settlement", () => {
    const out = computePayRun(snap([leaver()], [{ employeeId: E1,
      ...inputs }]));
    expect(everyProblem(out)).toEqual([]);
    const s = out.payslips[0]!.settlement!;
    expect(s.status).toBe("computed");
    if (s.status !== "computed") return;
    expect(s.total).toBe(direct().value.total);
    expect(s.includedInSif).toBe(false);
    expect(s.explanation.arReviewed).toBe(false);
    expect(s.notComputed).not.toContain(SERVICE_UNPAID_LEAVE_NOT_ENTERED);
    expect(out.gross).toBe(550000n);
  });

  it("entered unpaid leave over service lowers the gratuity", () => {
    // Review worked example: 200 unpaid days give 20,794.52, not 22,986.30.
    // An entry is used only where the records give nothing (null).
    const none = leaver({ inputs: { ...EMPTY_INPUTS,
      serviceUnpaidLeaveDays: null } });
    const out = computePayRun(snap([none], [{ employeeId: E1,
      unusedLeaveDays: 0, serviceUnpaidLeaveDays: 200 }]));
    const s = out.payslips[0]!.settlement!;
    expect(s.status === "computed" && s.gratuity).toBe(2079452n);
    expect(direct().value.gratuity).toBe(2298630n);
  });

  it("stored records win: an entry that differs is a named problem", () => {
    // Records say 0 unpaid days over service; typing 200 is not a way
    // to change the settlement (24bj 3: no manual edits).
    const out = computePayRun(snap([leaver()], [{ employeeId: E1,
      unusedLeaveDays: 0, serviceUnpaidLeaveDays: 200 }]));
    expect(out.payslips).toEqual([]);
    expect(out.uncomputed).toEqual([{ employeeId: E1,
      code: "VALIDATION_FAILED",
      missing: ["serviceUnpaidLeaveDays:differsFromRecords"] }]);
    // The same value as the records is no difference.
    const same = computePayRun(snap([leaver()], [{ employeeId: E1,
      unusedLeaveDays: 0, serviceUnpaidLeaveDays: 0 }]));
    expect(everyProblem(same)).toEqual([]);
  });

  it("an entered unused-leave day count that differs from the records is " +
    "a named problem", () => {
    const share = { num: 1860, den: 372, annualDays: 30, fullMonths: 2,
      workedInLastMonth: 15, daysInLastMonth: 31, takenDays: 0 };
    const withShare = leaver({ inputs: { ...EMPTY_INPUTS, unusedLeave:
      share } });
    expect(entryOverRecords({ employeeId: E1, unusedLeaveDays: 5 },
      withShare.inputs!)).toEqual([]);
    expect(entryOverRecords({ employeeId: E1, unusedLeaveDays: 6 },
      withShare.inputs!)).toEqual(["unusedLeaveDays:differsFromRecords"]);
  });

  it("compute_midmonth_leaver_uses_recurring_basic", () => {
    const mid = leaver({ lastWorkingDate: "2026-03-15" });
    const out = computePayRun(snap([mid], [{ employeeId: E1, ...inputs }]));
    expect(everyProblem(out)).toEqual([]);
    const s = out.payslips[0]!.settlement!;
    expect(s.status === "computed" && s.total).toBe(
      direct({ lwd: "2026-03-15" }).value.total);
    expect(s.status === "computed" && s.total).not.toBe(
      direct({ lwd: "2026-03-15", basic: 193548n }).value.total);
    // The month's pay is prorated by the engine: 15 of 31 days.
    expect(out.payslips[0]!.lines[0]!.amount).toBe(193548n);
  });

  it("compute_leaver_refused: the engine does not price a GCC national",
    () => {
      let code = "";
      try {
        calculateSettlement({ gratuity: { joiningDate: "2019-01-01",
          lastWorkingDate: "2026-03-31", unpaidLeaveDays: 0,
          lastBasicMonthly: fils(400000n), workerClass: "gcc-national" },
        unusedLeaveDays: 0 }, GRATUITY_PACKS);
      } catch (e) {
        code = (e as EngineError).code;
      }
      expect(code).not.toBe("");
      // The month's pay is refused by name too: no sourced rule.
      const out = computePayRun(snap([leaver({
        workerClass: "gcc-national" })], [{ employeeId: E1, ...inputs }]));
      expect(out.payslips).toEqual([]);
      expect(everyProblem(out)).toEqual([{ employeeId: E1,
        code: "VALIDATION_FAILED", missing: [`${code}: workerClass`] }]);
    });

  it("compute_leaver_needs_leave_days", () => {
    // Service unpaid days are counted from records unless a half day
    // makes the count a person's call (null): then they are named too.
    expect(everyProblem(computePayRun(snap([leaver()])))).toEqual([{
      employeeId: E1, code: "SETTLEMENT_INPUT_REQUIRED",
      missing: ["unusedLeaveDays"] }]);
    const half = leaver({ inputs: { ...EMPTY_INPUTS,
      serviceUnpaidLeaveDays: null } });
    expect(everyProblem(computePayRun(snap([half])))).toEqual([{
      employeeId: E1, code: "SETTLEMENT_INPUT_REQUIRED",
      missing: ["unusedLeaveDays", "serviceUnpaidLeaveDays"] }]);
    expect(everyProblem(computePayRun(snap([half], [{ employeeId: E1,
      unusedLeaveDays: 0 }])))).toEqual([{ employeeId: E1,
      code: "SETTLEMENT_INPUT_REQUIRED",
      missing: ["serviceUnpaidLeaveDays"] }]);
    expect(everyProblem(computePayRun(snap([half], [{ employeeId: E1,
      serviceUnpaidLeaveDays: 0 }])))[0]?.missing).toEqual(
      ["unusedLeaveDays"]);
  });

  it("compute_uae_national_not_applicable", () => {
    const out = computePayRun(snap([leaver({ workerClass: "uae-national" })],
      [{ employeeId: E1, ...inputs }]));
    expect(out.payslips[0]!.settlement).toMatchObject({
      status: "computed", outcome: "not-applicable",
      reason: UAE_NATIONAL_REASON });
  });

  it("compute_deterministic", () => {
    const amount = fc.bigInt({ min: 1n, max: 10_000_000n });
    const people = fc.array(fc.tuple(amount, amount),
      { minLength: 1, maxLength: 50 });
    fc.assert(fc.property(people, (ps) => {
      const s = snap(ps.map(([b, h], i) => emp({
        employeeId: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
        components: [
          { code: "basic", label: "B", amount: fils(b), sifBucket: "fixed" },
          { code: "housing", label: "H", amount: fils(h),
            sifBucket: "housing" }] })));
      const a = computePayRun(s);
      expect(computePayRun(s)).toEqual(a);
      const sum = a.payslips.flatMap((p) => p.lines)
        .reduce((n, l) => n + l.amount, 0n);
      expect(a.gross).toBe(sum);
    }), { numRuns: 100, seed: 20261129 });
  });
});
