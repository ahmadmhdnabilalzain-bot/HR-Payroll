import type {
  ComplianceCheck,
  EmiratisationReport,
  Exposure,
  Filing,
  Period,
  TraceLine,
} from "@payroll/contract";
import { gpssaLateAddition, parseAed } from "@payroll/engine";
import { daysBetween, deadlineStatus } from "../deadlines/status";
import { exposureFromTrace } from "./exposure";

/**
 * Pure: the compliance checks over loaded facts (Plan 11 Task 5).
 * Rule checks carry the trace line of the rule; product checks say
 * so and never carry a fine.
 */
export interface DatedFacts {
  period: Period;
  dueDate: string;
  alertFrom: string | null;
  rule: TraceLine;
  filing: Filing | null;
}

export interface ComplianceFacts {
  today: string;
  lastRun: { period: Period; sifErrorCount: number | null;
    contractMismatch: boolean | null } | null;
  wps: DatedFacts | null;
  gpssa: (DatedFacts & { applies: boolean }) | null;
  emiratisation: EmiratisationReport | null;
  chainOk: boolean;
}

type Status = ComplianceCheck["status"];
const NONE: Exposure = { status: "none" };
const ym = (p: Period) => `${p.year}-${String(p.month).padStart(2, "0")}`;

function check(id: ComplianceCheck["id"], label: string,
  basis: ComplianceCheck["basis"], status: Status,
  o: Partial<ComplianceCheck> = {}): ComplianceCheck {
  return { id, label, status, basis, rule: null, reason: null, fix: null,
    fixBy: null, exposure: NONE, ...o };
}

/** Pass on time, fail late or overdue, not assessed before due. */
function datedStatus(today: string, d: DatedFacts)
  : { status: Status; reason: string | null } {
  const s = deadlineStatus(today, d.dueDate, d.alertFrom,
    d.filing?.doneOn ?? null);
  if (s === "done") return { status: "pass", reason: null };
  if (s === "done-late" || s === "overdue") {
    return { status: "fail", reason: s === "overdue"
      ? "No payment recorded by the due date" : "Recorded after the due date" };
  }
  return { status: "not-assessed", reason: "NOT_DUE_YET" };
}

function wpsCheck(f: ComplianceFacts): ComplianceCheck {
  const label = "Salary paid through WPS for the last pay period";
  if (f.wps === null) {
    return check("wps-salary-last-period", label, "rule", "not-assessed",
      { reason: "NO_RUN_OR_RULE_PACK", exposure: { status: "not-assessed",
        reason: "UNSOURCED_PARAM:wpsFinePerWorkerFils" } });
  }
  const s = datedStatus(f.today, f.wps);
  return check("wps-salary-last-period", label, "rule", s.status, {
    rule: f.wps.rule, reason: s.reason,
    fix: s.status === "pass" ? null
      : `Record the salary payment for ${ym(f.wps.period)}`,
    fixBy: s.status === "pass" ? null : f.wps.alertFrom,
    exposure: { status: "not-assessed",
      reason: "UNSOURCED_PARAM:wpsFinePerWorkerFils" } });
}

function gpssaExposure(f: ComplianceFacts, g: DatedFacts): Exposure {
  const due = g.filing?.amountDue ?? null;
  if (due === null) {
    return { status: "not-assessed", reason: "AMOUNT_DUE_NOT_ENTERED" };
  }
  const late = Math.max(0, daysBetween(g.dueDate,
    g.filing?.doneOn ?? f.today));
  const r = gpssaLateAddition(parseAed(due), late, undefined, g.dueDate);
  return exposureFromTrace(r.value, r.trace, ["gpssaLateRounding"]);
}

function gpssaCheck(f: ComplianceFacts): ComplianceCheck {
  const label = "GPSSA contributions for the last pay period";
  const g = f.gpssa;
  if (g === null) {
    return check("gpssa-last-period", label, "rule", "not-assessed",
      { reason: "NO_RUN_OR_RULE_PACK", exposure: { status: "not-assessed",
        reason: "NO_RUN_OR_RULE_PACK" } });
  }
  if (!g.applies) {
    return check("gpssa-last-period", label, "rule", "not-applicable",
      { reason: "NO_UAE_NATIONALS" });
  }
  const s = datedStatus(f.today, g);
  return check("gpssa-last-period", label, "rule", s.status, {
    rule: g.rule, reason: s.reason, exposure: gpssaExposure(f, g),
    fix: s.status === "pass" ? null
      : `Record the GPSSA payment for ${ym(g.period)}`,
    fixBy: s.status === "pass" ? null : g.dueDate });
}

function sifCheck(f: ComplianceFacts): ComplianceCheck {
  const label = "Salary file of the last run has no format errors";
  const r = f.lastRun;
  if (r === null) {
    return check("sif-last-run-clean", label, "product-check",
      "not-assessed", { reason: "NO_APPROVED_RUN" });
  }
  if (r.sifErrorCount === 0) {
    return check("sif-last-run-clean", label, "product-check", "pass");
  }
  return check("sif-last-run-clean", label, "product-check", "fail", {
    reason: r.sifErrorCount === null ? "NO_SIF_FILE" : "SIF_ERRORS",
    fix: `Generate and check the salary file for ${ym(r.period)}` });
}

const EMIRATISATION: Record<EmiratisationReport["status"], Status> = {
  "on-target": "pass", "below-target": "fail",
  "needs-input": "not-assessed", "not-applicable": "not-applicable" };

function emiratisationCheck(f: ComplianceFacts): ComplianceCheck {
  const label = "Emiratisation target at the next checkpoint";
  const e = f.emiratisation;
  if (e === null) {
    return check("emiratisation-next-checkpoint", label, "rule",
      "not-assessed", { reason: "NO_REPORT" });
  }
  const status = EMIRATISATION[e.status];
  const fine = e.fineExposure === null ? null : parseAed(e.fineExposure);
  return check("emiratisation-next-checkpoint", label, "rule", status, {
    rule: e.trace[0] ?? null, fixBy: status === "fail" ? e.checkpoint : null,
    reason: e.missingInputs.length > 0 ? "MISSING_INPUTS" : null,
    exposure: status === "not-applicable" ? NONE
      : exposureFromTrace(fine, e.trace, []) });
}

function chainCheck(f: ComplianceFacts): ComplianceCheck {
  return check("audit-chain", "Audit log hash chain verifies",
    "product-check", f.chainOk ? "pass" : "fail",
    f.chainOk ? {} : { reason: "CHAIN_BROKEN" });
}

function contractCheck(f: ComplianceFacts): ComplianceCheck {
  const label = "Contract salary figures match the last run";
  const r = f.lastRun;
  const status: Status = r === null || r.contractMismatch === null
    ? "not-assessed" : r.contractMismatch ? "fail" : "pass";
  return check("contract-figures", label, "product-check", status, {
    reason: status === "not-assessed" ? "CONTRACT_FIGURES_MISSING" : null,
    fix: status === "fail" ? "Check the contract figures with HR" : null });
}

export function buildChecks(f: ComplianceFacts): ComplianceCheck[] {
  return [wpsCheck(f), gpssaCheck(f), sifCheck(f), emiratisationCheck(f),
    chainCheck(f), contractCheck(f)];
}
