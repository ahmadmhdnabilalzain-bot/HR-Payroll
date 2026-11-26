import type { ComplianceCheck, TraceLine } from "@payroll/contract";
import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  exposureFromTrace,
  scoreChecks,
  sumExposure,
} from "../src/compliance/exposure";

type Status = TraceLine["rules"][number]["status"];
const line = (rules: [string, Status, boolean?][]): TraceLine => ({
  id: "x", label: "x", formula: "x", inputs: {}, result: "0",
  rules: rules.map(([key, status, overridden]) => ({ key, value: "1",
    status, packId: "p", packVersion: "1", overridden: overridden ?? false })),
});

function c(status: ComplianceCheck["status"],
  exposure: ComplianceCheck["exposure"]): ComplianceCheck {
  return { id: "audit-chain", label: "x", status, basis: "rule",
    rule: null, reason: null, fix: null, fixBy: null, exposure };
}

describe("exposureFromTrace", () => {
  it("exposure_official_rules_computed", () => {
    const t = [line([["gpssaLateDailyBps", "official"],
      ["gpssaLateRounding", "convention"]])];
    expect(exposureFromTrace(fils(3000n), t, ["gpssaLateRounding"]))
      .toEqual({ status: "computed", amount: "30.00", trace: t });
  });
  it("exposure_convention_not_assessed", () => {
    expect(exposureFromTrace(fils(3000n),
      [line([["a", "official"], ["b", "convention"]])], []))
      .toEqual({ status: "not-assessed", reason: "DEPENDS_ON_CONVENTION" });
  });
  it("exposure_override_not_assessed", () => {
    expect(exposureFromTrace(fils(3000n), [line([["a", "official", true]])],
      [])).toEqual({ status: "not-assessed",
      reason: "DEPENDS_ON_OVERRIDE" });
  });
  it("exposure_null_amount", () => {
    expect(exposureFromTrace(null, [], [])).toEqual(
      { status: "not-assessed", reason: "UNSOURCED_PARAM" });
  });
  it("exposure_null_when_nothing_computed (Review Focus 4)", () => {
    const checks = [c("pass", { status: "none" }),
      c("fail", { status: "not-assessed", reason: "x" }),
      c("not-assessed", { status: "not-assessed", reason: "y" }),
      c("not-assessed", { status: "none" })];
    expect(sumExposure(checks)).toEqual({ computedTotal: null,
      computedCount: 0, notAssessedCount: 2 });
    expect(scoreChecks(checks).percent).toBe(50);
    expect(scoreChecks([c("not-assessed", { status: "none" })]).percent)
      .toBeNull();
    const two = [c("fail", { status: "computed", amount: "30.00",
      trace: [] }), c("fail", { status: "computed", amount: "0.50",
      trace: [] })];
    expect(sumExposure(two).computedTotal).toBe("30.50");
  });
});
