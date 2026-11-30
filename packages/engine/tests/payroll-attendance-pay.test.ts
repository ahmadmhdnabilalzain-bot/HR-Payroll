import { describe, expect, it } from "vitest";
import {
  ATTENDANCE_PAY_OFF,
  attendanceWindow,
  calculatePayslip,
  carriedOvertimePay,
  DEFAULT_PAYROLL_PACKS,
  EARLY_LEAVE_REF,
  planAttendancePay,
  withAttendancePay,
  type AttendanceDayIn,
  type AttendancePayPolicy,
} from "../src";
import { fx } from "./payroll-fixture";

const day = (date: string, worked: number, extra: Partial<
  AttendanceDayIn> = {}): AttendanceDayIn => ({ date, worked,
  standard: 480, paidOvertime: 0, excused: false, ...extra });

const ON: AttendancePayPolicy = { shortDay: "deduct-minutes",
  graceMinutes: 0, extraHours: "pay" };

const slip = (i = fx()) => calculatePayslip(i, DEFAULT_PAYROLL_PACKS).value;

describe("attendance window and the cut-off day", () => {
  it("no cut-off day: the calendar month", () => {
    expect(attendanceWindow(2026, 10, null))
      .toEqual({ from: "2026-10-01", to: "2026-10-31" });
    expect(attendanceWindow(2026, 2, null).to).toBe("2026-02-28");
  });
  it("a cut-off day: after it last month, up to it this month", () => {
    expect(attendanceWindow(2026, 10, 20))
      .toEqual({ from: "2026-09-21", to: "2026-10-20" });
    expect(attendanceWindow(2026, 1, 15))
      .toEqual({ from: "2025-12-16", to: "2026-01-15" });
  });
  it("the cut-off day changes which days count", () => {
    const days = [day("2026-06-10", 420), day("2026-06-25", 420)];
    const all = planAttendancePay(fx(), days, ON, null,
      DEFAULT_PAYROLL_PACKS);
    const cut = planAttendancePay(fx(), days, ON, 20,
      DEFAULT_PAYROLL_PACKS);
    expect(all.shortMinutes).toBe(120);
    expect(cut.shortMinutes).toBe(60);
    expect(cut.outside).toEqual(["2026-06-25"]);
  });
});

describe("policies off: nothing changes", () => {
  it("a short day and an extra day cost and pay nothing", () => {
    const days = [day("2026-06-10", 300), day("2026-06-11", 600)];
    const plan = planAttendancePay(fx(), days, ATTENDANCE_PAY_OFF, null,
      DEFAULT_PAYROLL_PACKS);
    expect(plan.deduction).toBeNull();
    expect(plan.overtime).toEqual([]);
    expect(withAttendancePay(fx(), plan)).toEqual(fx());
    expect(plan.shortMinutes).toBe(300 - 120);
  });
});

describe("early leaving deducts through the engine", () => {
  it("prices the minutes short at the basic hourly rate", () => {
    // 10,000 basic, 30-day divisor, 8 h: 60 minutes = 41.67.
    const plan = planAttendancePay(fx(), [day("2026-06-10", 420)], ON,
      null, DEFAULT_PAYROLL_PACKS);
    expect(plan.deduction).toEqual({ ref: EARLY_LEAVE_REF,
      kind: "violation", amount: 4167n, consentOnFile: true });
    const s = slip(withAttendancePay(fx(), plan));
    expect(s.deductions.find((l) => l.traceId.endsWith(EARLY_LEAVE_REF))
      ?.amount).toBe(4167n);
    expect(s.net).toBe(slip().net - 4167n);
    expect(plan.trace.map((l) => l.id)).toContain("att.short");
  });
  it("the grace minutes come off each day", () => {
    const plan = planAttendancePay(fx(), [day("2026-06-10", 470),
      day("2026-06-11", 420)], { ...ON, graceMinutes: 15 }, null,
    DEFAULT_PAYROLL_PACKS);
    expect(plan.shortMinutes).toBe(45);
    expect(plan.days[0]?.use).toBe("even");
  });
  it("the Article 25 cap holds back what is above it", () => {
    const days = Array.from({ length: 20 }, (_, i) =>
      day(`2026-06-${String(i + 1).padStart(2, "0")}`, 60));
    const plan = planAttendancePay(fx(), days, ON, null,
      DEFAULT_PAYROLL_PACKS);
    const s = slip(withAttendancePay(fx(), plan));
    const taken = s.deductions.find((l) =>
      l.traceId.endsWith(EARLY_LEAVE_REF))!.amount;
    expect(taken).toBeLessThan(plan.deduction!.amount);
    expect(s.deferred.find((d) => d.ref === EARLY_LEAVE_REF)?.reason)
      .toBe("kind-cap");
  });
  it("an excused day costs nothing", () => {
    const plan = planAttendancePay(fx(), [day("2026-06-10", 200,
      { excused: true })], ON, null, DEFAULT_PAYROLL_PACKS);
    expect(plan.deduction).toBeNull();
  });
});

describe("extra hours feed overtime only when on", () => {
  it("adds only what approved overtime has not paid", () => {
    const base = fx({ overtime: [{ date: "2026-06-10", minutes: 60,
      nightMinutes: 0 }] });
    const plan = planAttendancePay(base, [day("2026-06-10", 600,
      { paidOvertime: 60 }), day("2026-06-11", 540)], ON, null,
    DEFAULT_PAYROLL_PACKS);
    expect(plan.extraMinutes).toBe(120);
    const after = withAttendancePay(base, plan);
    expect(after.overtime).toEqual([
      { date: "2026-06-10", minutes: 120, nightMinutes: 0 },
      { date: "2026-06-11", minutes: 60, nightMinutes: 0 }]);
    expect(slip(after).gross).toBeGreaterThan(slip(base).gross);
  });
  it("days of the month before are priced on their own month", () => {
    const plan = planAttendancePay(fx(), [day("2026-05-25", 540)], ON,
      20, DEFAULT_PAYROLL_PACKS);
    expect(plan.overtime).toEqual([]);
    expect(plan.carried).toHaveLength(1);
    const c = carriedOvertimePay(fx(), plan, DEFAULT_PAYROLL_PACKS);
    expect(c.amount).toBeGreaterThan(0n);
    expect(c.trace[0]?.id.startsWith("att.carried.")).toBe(true);
  });
});
