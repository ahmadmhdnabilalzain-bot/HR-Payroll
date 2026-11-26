import type {
  ComplianceCheck,
  ComplianceScore,
  Exposure,
  TraceLine,
} from "@payroll/contract";
import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import { parseAed, toMoney } from "../db/money";

/**
 * Pure (Ruling 10). An amount is `computed` only when every rule that
 * sets it is `official` or `secondary` and none is overridden; rules
 * named in `exemptKeys` (rounding modes) do not count. Anything else
 * is `not-assessed` with a reason. Nothing unsourced becomes zero.
 */
export function exposureFromTrace(amount: Fils | null, trace: TraceLine[],
  exemptKeys: readonly string[]): Exposure {
  if (amount === null) {
    return { status: "not-assessed", reason: "UNSOURCED_PARAM" };
  }
  const rules = trace.flatMap((l) => l.rules)
    .filter((r) => !exemptKeys.includes(r.key));
  const weak = rules.find((r) => r.status !== "official" &&
    r.status !== "secondary");
  if (weak !== undefined) {
    return { status: "not-assessed",
      reason: `DEPENDS_ON_${weak.status.toUpperCase()}` };
  }
  if (rules.some((r) => r.overridden)) {
    return { status: "not-assessed", reason: "DEPENDS_ON_OVERRIDE" };
  }
  return { status: "computed", amount: toMoney(amount), trace };
}

/** Ruling 11: the percent counts assessed checks only. */
export function scoreChecks(checks: ComplianceCheck[])
  : ComplianceScore["score"] {
  const n = (s: ComplianceCheck["status"]) =>
    checks.filter((c) => c.status === s).length;
  const passed = n("pass");
  const failed = n("fail");
  const base = passed + failed;
  return { passed, failed, notAssessed: n("not-assessed"),
    notApplicable: n("not-applicable"),
    percent: base === 0 ? null : Math.round(passed * 100 / base) };
}

/** The total of computed exposures; null when none is computed. */
export function sumExposure(checks: ComplianceCheck[])
  : ComplianceScore["exposure"] {
  const computed = checks.flatMap((c) => c.exposure.status === "computed"
    ? [c.exposure.amount] : []);
  const total = computed.reduce((n, a) => n + parseAed(a), 0n);
  return { computedTotal: computed.length === 0 ? null
    : toMoney(fils(total)), computedCount: computed.length,
  notAssessedCount: checks.filter((c) =>
    c.exposure.status === "not-assessed").length };
}
