import { describe, expect, it } from "vitest";
import { accountDays } from "../src/payroll/days";
import { NOT_COMPUTED } from "../src/payroll/not-computed";
import { validatePayslipInput } from "../src/payroll/validate";
import { TraceBuilder } from "../src/trace";
import { absent, dates, fx, P, type FxPatch } from "./payroll-fixture";

function account(patch: FxPatch) {
  const input = fx(patch);
  const t = new TraceBuilder();
  const d = accountDays(input, validatePayslipInput(input, P), P, t);
  return { d, t };
}

describe("Art 30(4) sick-child leave", () => {
  it("pays the first 30 days in full (June, 10 days)", () => {
    const { d } = account({ absences: absent("companion",
      dates("2026-06", 1, 10)) });
    expect(d.companion).toEqual({ fullPay: 10, halfPay: 0, unpaid: 0,
      beyond: 0, probation: 0, usedAfter: 10 });
    expect(d.unpaidDays).toBe(0);
    expect(d.paidHalfDays).toBe(60n);
  });
  it("steps to unpaid after 30 days used before", () => {
    const { d } = account({ companionDaysUsedBefore: 25,
      absences: absent("companion", dates("2026-06", 1, 10)) });
    expect(d.companion).toMatchObject({ fullPay: 5, unpaid: 5,
      beyond: 0, usedAfter: 35 });
    expect(d.unpaidDays).toBe(5);
    expect(d.paidHalfDays).toBe(50n);
  });
  it("flags days beyond 30 + 30 as unpaid", () => {
    const { d } = account({ companionDaysUsedBefore: 58,
      absences: absent("companion", dates("2026-06", 1, 5)) });
    expect(d.companion).toMatchObject({ unpaid: 2, beyond: 3 });
    expect(d.unpaidDays).toBe(5);
    expect(d.flags.map((f) => f.code))
      .toContain("COMPANION_LEAVE_OVER_MAX");
  });
  it("reads 30 and 30 from the leave pack rule (Art 30(4))", () => {
    const { t } = account({ absences: absent("companion",
      dates("2026-06", 1, 2)) });
    const line = t.lines().find((l) => l.id === "leave.companion");
    expect(line?.rules.map((r) => `${r.key}=${r.value}`))
      .toEqual(["leaveCompanionFullPayDays=30",
        "leaveCompanionUnpaidDays=30"]);
  });
  it("is silent when there is none, and refuses a bad counter", () => {
    expect(account({}).d.companion).toBeNull();
    expect(() => validatePayslipInput(
      fx({ companionDaysUsedBefore: -1 }), P)).toThrow();
  });
  it("no longer lists Art 30(4) as treated as paid days", () => {
    expect(NOT_COMPUTED.join("\n")).not.toContain("companion Art 30(4)");
  });
});
