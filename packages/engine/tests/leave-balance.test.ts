import { describe, expect, it } from "vitest";
import {
  bereavementKinDays,
  leaveBalance,
  leaveRule,
  type LeaveKind,
} from "../src/leave/balance";
import { LEAVE_PACKS } from "../src/rules/leave-pack";
import { sourceOf } from "../src/sources";
import { TraceBuilder } from "../src/trace";
import { accountDays } from "../src/payroll/days";
import { validatePayslipInput } from "../src/payroll/validate";
import { absent, dates, fx, P } from "./payroll-fixture";

const ON = "2026-10-27";
const next = (kind: LeaveKind, used: number, probation: string | null =
  null) => leaveBalance({ kind, usedDays: used, nextDate: ON,
  probationEndDate: probation });

describe("sick leave bands at their boundaries (Art 31(3))", () => {
  it.each([
    [0, "full"], [14, "full"], [15, "half"], [44, "half"], [45, "unpaid"],
    [89, "unpaid"], [90, "beyond"],
  ] as const)("after %i days used the next day is %s", (used, band) => {
    expect(next("sick", used).nextBand).toBe(band);
  });
  it("counts what is left", () => {
    const b = next("sick", 13);
    expect([b.entitlementDays, b.remainingDays, b.nextDay,
      b.daysLeftInBand]).toEqual([90, 77, 14, 2]);
  });
  it("the day after the 90th is beyond the law, no days left", () => {
    const b = next("sick", 90);
    expect([b.remainingDays, b.daysLeftInBand]).toEqual([0, null]);
  });
  it("probation: the end day is unpaid, the day after is full pay", () => {
    const end = "2026-10-27";
    const on = (nextDate: string) => leaveBalance({ kind: "sick",
      usedDays: 0, nextDate, probationEndDate: end }).nextBand;
    expect(on("2026-10-27")).toBe("probation");
    expect(on("2026-10-28")).toBe("full");
  });
});

describe("maternity bands (Art 30(1), 30(2))", () => {
  it.each([
    [0, "full"], [44, "full"], [45, "half"], [59, "half"], [60, "unpaid"],
    [104, "unpaid"], [105, "beyond"],
  ] as const)("after %i days used the next day is %s", (used, band) => {
    expect(next("maternity", used).nextBand).toBe(band);
  });
  it("entitlement is 60 days; the unpaid extension is not counted", () => {
    expect(next("maternity", 10).entitlementDays).toBe(60);
    expect(next("maternity", 10).remainingDays).toBe(50);
  });
});

describe("the balance and the payslip read the same steps", () => {
  it("each used-before value gives the band the payslip charges", () => {
    for (const used of [0, 14, 15, 44, 45, 89, 90]) {
      const input = fx({ sickDaysUsedBefore: used,
        absences: absent("sick", dates("2026-06", 2, 2)) });
      const d = accountDays(input, validatePayslipInput(input, P), P,
        new TraceBuilder()).sick!;
      const band = leaveBalance({ kind: "sick", usedDays: used,
        nextDate: "2026-06-02", probationEndDate: null }).nextBand;
      const charged = d.fullPay === 1 ? "full" : d.halfPay === 1 ? "half"
        : d.unpaid === 1 ? "unpaid" : "beyond";
      expect([used, band]).toEqual([used, charged]);
    }
  });
});

describe("the other Article 32 types", () => {
  it("carries the law's days with a source on every param", () => {
    expect(leaveRule("parental", ON).days).toBe(5);
    expect(leaveRule("parental", ON).dayBasis).toBe("working");
    expect(leaveRule("bereavement", ON).days).toBe(5);
    expect(bereavementKinDays(ON)).toBe(3);
    expect(leaveRule("study", ON).days).toBe(10);
    expect(leaveRule("study", ON).minServiceYears).toBe(2);
    expect(leaveRule("annual", ON).days).toBe(30);
    for (const [key, p] of Object.entries(LEAVE_PACKS[0]!.params)) {
      if (p.status === "unsourced") continue;
      expect([key, p.source !== null]).toEqual([key, true]);
      expect(sourceOf(p.source!.note.length > 0 ? idOf(p.source!.note) :
        "ENGINE_CONVENTION")).toBeTruthy();
    }
  });
  it("proof rules: sick and Art 32 types by law, maternity by convention",
    () => {
      expect(leaveRule("sick", ON).proofSource).toBe("law");
      expect(leaveRule("bereavement", ON).proofSource).toBe("law");
      expect(leaveRule("maternity", ON).proofSource).toBe("convention");
      expect(leaveRule("unpaid", ON).proofRequired).toBe(false);
    });
  it("a single band ends at the entitlement, then is beyond", () => {
    expect(next("parental", 4).nextBand).toBe("full");
    expect(next("parental", 5).nextBand).toBe("beyond");
  });
  it("Hajj is not in the text: no days, company policy", () => {
    const r = leaveRule("hajj", ON);
    expect([r.days, r.whose, r.bands.length]).toEqual([null,
      "company policy", 0]);
    expect(LEAVE_PACKS[0]!.params.leaveHajjDays!.status)
      .toBe("unsourced");
  });
});

describe("company policy over the law", () => {
  it("says whose rule applies and flags a value below the law", () => {
    const law = leaveRule("sick", ON);
    expect([law.whose, law.changed]).toEqual(["law", []]);
    const more = leaveRule("sick", ON, { sickFullPayDays: 20 });
    expect([more.whose, more.changed, more.belowLaw])
      .toEqual(["company policy", ["sickFullPayDays"], []]);
    expect(leaveBalance({ kind: "sick", usedDays: 17, nextDate: ON,
      probationEndDate: null, policy: { sickFullPayDays: 20 } })
      .nextBand).toBe("full");
    const less = leaveRule("study", ON, { leaveStudyDays: 6 });
    expect(less.belowLaw).toEqual(["leaveStudyDays"]);
  });
});

/** The source id whose note a param carries (test helper). */
function idOf(note: string): string {
  const ids = ["DL33_ART30_4", "DL33_ART31_1", "DL33_ART32",
    "DL33_ART33", "DL33_ART34", "ENGINE_CONVENTION"];
  return ids.find((i) => {
    try { return sourceOf(i).note === note; } catch { return false; }
  }) ?? "ENGINE_CONVENTION";
}
