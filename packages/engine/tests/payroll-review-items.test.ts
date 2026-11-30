import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
} from "../src/payroll/payslip";
import { daysEmployedIn, proratedContributions }
  from "../src/payroll/contrib-proration";
import {
  SICK_MISCONDUCT_SOURCES,
  sickMisconductCheck,
} from "../src/payroll/misconduct-sick";
import { absent, dates, fx, nationalFx, codeOf } from "./payroll-fixture";

const run = (input: ReturnType<typeof fx>, ov?: Record<string, never>) =>
  calculatePayslip(input, DEFAULT_PAYROLL_PACKS, ov);
const codes = (r: ReturnType<typeof run>) =>
  r.value.flags.map((f) => f.code);

describe("M5 sick days in probation", () => {
  const input = fx({ employee: { probationEndDate: "2026-06-03" },
    absences: absent("sick", dates("2026-06", 2, 5)) });
  it("flags unpaid sick days in probation with the source id", () => {
    const r = run(input);
    const f = r.value.flags.find((x) => x.code === "SICK_LEAVE_IN_PROBATION");
    expect(f?.detail).toEqual({ days: "2", probationEnd: "2026-06-03",
      source: "DL33_ART31" });
    expect(f?.message).toContain("Art 31(2)");
    expect(r.value.unpaidDays).toBe(2);
  });
  it("explains it in the trace with the probation rule", () => {
    const line = run(input).trace.find((l) => l.id ===
      "leave.sick-probation");
    expect(line?.result).toBe("2");
    expect(line?.rules.map((x) => x.key)).toEqual(["sickPaidInProbation"]);
  });
  it("gives no flag when none of the sick days is in probation", () => {
    const r = run(fx({ absences: absent("sick", dates("2026-06", 2, 5)) }));
    expect(codes(r)).not.toContain("SICK_LEAVE_IN_PROBATION");
  });
  it("gives no flag when the caller makes probation sick days paid", () => {
    const r = run(input, { sickPaidInProbation: true } as never);
    expect(codes(r)).not.toContain("SICK_LEAVE_IN_PROBATION");
    expect(r.value.unpaidDays).toBe(0);
  });
});

describe("M1 Law 7 joining and leaving in one month", () => {
  const same = { joiningDate: "2026-06-10", leavingDate: "2026-06-20" };
  const l7 = (employee: object) => nationalFx({ employee }, {
    regime: "law7-1999", fixingMonth: "2026-06" });
  // The national payslip path leaves pension "Not computed"; the
  // contribution step is `calculatePayslip` itself.
  it("is verified: the payslip path drops the month and says so", () => {
    const r = run(l7(same));
    expect(r.value.employerCost).toBe(0n);
    const f = r.value.flags.find((x) =>
      x.code === "GPSSA_JOINED_AND_LEFT_SAME_MONTH");
    expect(f?.detail.source).toBe("L7_ART10");
    expect(f?.message).toContain("unsourced");
  });
  it("gives no such flag for a leaver who joined earlier, or DL57", () => {
    const early = nationalFx({ employee: { leavingDate: "2026-06-20" } },
      { regime: "law7-1999" });
    expect(codes(run(early)))
      .not.toContain("GPSSA_JOINED_AND_LEFT_SAME_MONTH");
    const dl57 = nationalFx({ employee: same }, { fixingMonth: "2026-06" });
    const r = run(dl57);
    expect(codes(r)).not.toContain("GPSSA_JOINED_AND_LEFT_SAME_MONTH");
    expect(r.value.employerCost).toBeGreaterThan(0n);
  });
  it("the contribution lines stay Not computed, never guessed", () => {
    const d = daysEmployedIn("2026-06-10", "2026-06-20", 2026, 6);
    expect(d.partial).toBe("joining");
    const lines = proratedContributions({ scheme: "gpssa-law7",
      onDate: "2026-06-01", basic: fils(1000000n), allowances: fils(0n),
      ...d }, { gpssaContributionSalaryBase: "basic" });
    for (const l of lines) {
      expect(l.computed).toBe(false);
      expect(l.amount).toBeNull();
      expect(l.reasons.join(" ")).toContain("no text read says how Law " +
        "7/1999 treats the joining month");
    }
  });
});

describe("M10 two daily bases are explicit conventions", () => {
  // Proration counts calendar days (28 to 31); overtime, rest-day pay,
  // encashment and the deduction caps divide by 30. Both are rule-pack
  // params of status "convention" and appear in the trace.
  const r = run(fx({ absences: absent("unpaid", ["2026-07-02"]),
    year: 2026, month: 7,
    overtime: [{ date: "2026-07-03", minutes: 60, nightMinutes: 0 }] }));
  it("shows both conventions in the trace", () => {
    const rules = r.trace.flatMap((l) => l.rules);
    const find = (key: string) => rules.find((x) => x.key === key);
    expect(find("prorationBasis")).toMatchObject({ value: "calendar-days",
      status: "convention" });
    expect(find("dailyDivisor")).toMatchObject({ value: "30",
      status: "convention" });
  });
  it("prorates a 31-day month by 31 and overtime by 30", () => {
    const basic = r.trace.find((l) => l.id === "earn.basic")!;
    expect(basic.inputs["paidHalfDays"]).toBe("60");
    expect(basic.inputs["totalHalfDays"]).toBe("62");
    const ot = r.trace.find((l) => l.id === "earn.overtime.normal")!;
    expect(ot.inputs["dailyDivisor"]).toBe("30");
  });
});

describe("M11(a) deductions take all of the basic", () => {
  const input = fx({ employee: { basicMonthly: fils(200000n),
    allowances: [{ code: "housing", kind: "housing",
      monthly: fils(1300000n) }] },
  loans: [{ ref: "L1", instalment: fils(750000n),
    balance: fils(5000000n), consentOnFile: true }] });
  it("flags a zero fixed amount in the salary file", () => {
    const r = run(input);
    const f = r.value.flags.find((x) => x.code === "WPS_FIXED_PAY_ZERO");
    expect(f?.detail).toEqual({ basic: "200000", deductions: "750000" });
    expect(r.value.net).toBe(750000n);
  });
  it("gives no flag when basic is left", () => {
    expect(codes(run(fx({ loans: [{ ref: "L1", instalment: fils(50000n),
      balance: fils(500000n), consentOnFile: true }] }))))
      .not.toContain("WPS_FIXED_PAY_ZERO");
  });
});

describe("M11(b) half-pay days and unpaid leave days", () => {
  it("accepted: half-pay days are paid, so not unpaid days", () => {
    const r = run(fx({ absences: absent("sick", dates("2026-06", 1, 20)) }));
    expect(r.value.unpaidDays).toBe(0);
    const days = r.trace.find((l) => l.id === "payroll.days")!;
    expect(days.inputs["halfPayDays"]).toBe("5");
    expect(days.result).toBe("55/60");
  });
  it("sick days beyond full and half pay are unpaid days", () => {
    const r = run(fx({ sickDaysUsedBefore: 40,
      absences: absent("sick", dates("2026-06", 1, 10)) }));
    // days 41-45 half pay, 46-50 unpaid
    expect(r.value.unpaidDays).toBe(5);
  });
});

describe("sickMisconductCheck", () => {
  it("marks flagged sick days unpaid with both sources", () => {
    const r = sickMisconductCheck({ days: ["2026-06-03", "2026-06-02",
      "2026-06-03"], reason: "alcohol-or-drugs" });
    expect(r).toMatchObject({ unpaidDays: 2, paid: false,
      unpaidDates: ["2026-06-02", "2026-06-03"], decidedBy: "caller",
      sourceIds: ["DL33_ART31_4", "ER1_2022_ART20"] });
    expect(r.notes.join(" ")).toContain("none is on file");
  });
  it("misconduct alone cites Art 31(4) only", () => {
    const r = sickMisconductCheck({ days: ["2026-06-02"],
      reason: "misconduct" });
    expect(r.sourceIds).toEqual(["DL33_ART31_4"]);
    expect(r.sources[0]).toEqual(SICK_MISCONDUCT_SOURCES["DL33_ART31_4"]);
  });
  it("safety instructions: notes the worker's confirmed awareness", () => {
    const r = sickMisconductCheck({ days: ["2026-06-02"],
      reason: "safety-instructions" });
    expect(r.notes.join(" ")).toContain("confirmed awareness");
    expect(sickMisconductCheck({ days: ["2026-06-02"],
      reason: "alcohol-or-drugs", authorityReportOnFile: true })
      .notes.join(" ")).not.toContain("awareness");
  });
  it("accepts a report on file and no days", () => {
    const r = sickMisconductCheck({ days: [], reason: "alcohol-or-drugs",
      authorityReportOnFile: true });
    expect(r.unpaidDays).toBe(0);
    expect(r.notes).toEqual([]);
  });
  it("refuses a bad date", () => {
    expect(codeOf(() => sickMisconductCheck({ days: ["2026-13-01"],
      reason: "misconduct" }))).toBe("INVALID_INPUT");
  });
});
