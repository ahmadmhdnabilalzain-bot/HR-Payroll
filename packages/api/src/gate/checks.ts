import type {
  GateCode,
  GateFinding,
  GateReport,
  GateSeverity,
  VarianceCause,
} from "@payroll/contract";
import type { Fils } from "@payroll/engine";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { varianceCauses, type GateEmployee } from "./variance";

/**
 * The pre-pay gate's rules (Plan 11 Task 2), pure over loaded rows.
 * Contract and variance checks are product checks, not legal findings.
 */

/** Product default, not law: a total change above 10% needs review. */
export const TOTAL_VARIANCE_REVIEW_BPS = 1000;

/**
 * WPS warnings shown as `info`, not `review` (Ruling 26): the routing
 * table is known to be partial. Product default, not law.
 */
export const WPS_INFO_CODES: readonly string[] = ["ROUTING_UNKNOWN"];

export interface GateInput {
  runId: string;
  inputHash: string;
  current: GateEmployee[];
  previous: { employeeId: string; gross: Fils; salaryVersion: number }[] |
    null;
  addedAfterRun: string[];
  wpsSettingsMissing: boolean;
  bankMissing: string[];
  sifFindings: { code: string; severity: "error" | "warning" }[] | null;
  pendingLeave: { employeeId: string }[];
  pendingClaimCount: number;
  /** The record effective on the period's last day, per employee. */
  contracts: { employeeId: string; basic: Fils; total: Fils }[];
  /** Run employee ids grouped by equal IBAN (computed in memory). */
  ibanGroups: string[][];
  acks: { fingerprint: string; by: string; at: string }[];
}

type Raw = Omit<GateFinding, "fingerprint" | "acknowledged">;

function raw(code: GateCode, severity: GateSeverity, employeeIds: string[],
  detail: Record<string, string> = {}, causes: VarianceCause[] = []): Raw {
  return { code, severity, employeeIds: [...employeeIds].sort(), causes,
    detail };
}

const sum = (xs: Fils[]) => xs.reduce((n, x) => n + x, 0n);

function perEmployeeVariance(i: GateInput): Raw[] {
  const prev = new Map(i.previous!.map((p) => [p.employeeId, p]));
  const out: Raw[] = [];
  for (const cur of i.current) {
    const p = prev.get(cur.employeeId);
    if (p !== undefined && p.gross === cur.gross) continue;
    const causes = varianceCauses(cur, p);
    out.push(causes.length > 0
      ? raw("VARIANCE_EXPLAINED", "info", [cur.employeeId], {}, causes)
      : raw("VARIANCE_UNEXPLAINED", "review", [cur.employeeId]));
  }
  const now = new Set(i.current.map((c) => c.employeeId));
  for (const p of i.previous!.filter((x) => !now.has(x.employeeId))) {
    out.push(raw("VARIANCE_EXPLAINED", "info", [p.employeeId], {},
      ["NOT_IN_RUN"]));
  }
  return out;
}

function totalVariance(i: GateInput): Raw[] {
  const before = sum(i.previous!.map((p) => p.gross));
  const after = sum(i.current.map((c) => c.gross));
  const diff = after > before ? after - before : before - after;
  if (before === 0n) return [];
  const limit = BigInt(TOTAL_VARIANCE_REVIEW_BPS) * before;
  if (diff * 10000n <= limit) return [];
  const bps = (diff * 10000n / before).toString();
  return [raw("TOTAL_VARIANCE_HIGH", "review", [], { bps })];
}

function variance(i: GateInput, notRun: string[]): Raw[] {
  if (i.previous === null) {
    notRun.push("variance");
    return [raw("NO_PREVIOUS_RUN", "info", [])];
  }
  return [...perEmployeeVariance(i), ...totalVariance(i)];
}

const ids = (xs: GateEmployee[], keep: (e: GateEmployee) => boolean) =>
  xs.filter(keep).map((e) => e.employeeId);

function changedInputs(i: GateInput): Raw[] {
  const out: Raw[] = [];
  if (i.addedAfterRun.length > 0) {
    out.push(raw("EMPLOYEE_ADDED_AFTER_RUN", "error", i.addedAfterRun));
  }
  const salary = ids(i.current, (e) =>
    e.currentSalaryVersion > e.salaryVersion);
  if (salary.length > 0) {
    out.push(raw("SALARY_CHANGED_AFTER_RUN", "review", salary));
  }
  const leave = ids(i.current, (e) =>
    e.currentUnpaidLeaveDays !== e.unpaidLeaveDays);
  if (leave.length > 0) out.push(raw("UNPAID_LEAVE_CHANGED", "error", leave));
  return out;
}

function pending(i: GateInput): Raw[] {
  const out: Raw[] = [];
  const inRun = new Set(i.current.map((c) => c.employeeId));
  const leave = [...new Set(i.pendingLeave.map((p) => p.employeeId))]
    .filter((id) => inRun.has(id));
  if (leave.length > 0) out.push(raw("LEAVE_PENDING", "review", leave));
  if (i.pendingClaimCount > 0) {
    out.push(raw("CLAIMS_PENDING", "review", [],
      { count: String(i.pendingClaimCount) }));
  }
  return out;
}

function contractFields(e: GateEmployee, c: { basic: Fils; total: Fils })
  : string[] {
  return [...(e.recurringBasic !== c.basic ? ["basic"] : []),
    ...(e.recurringTotal !== c.total ? ["total"] : [])];
}

function contracts(i: GateInput, notRun: string[]): Raw[] {
  const by = new Map(i.contracts.map((c) => [c.employeeId, c]));
  const missing: string[] = [];
  const out: Raw[] = [];
  for (const e of i.current) {
    const c = by.get(e.employeeId);
    if (c === undefined) {
      missing.push(e.employeeId);
      notRun.push(`contract:${e.employeeId}`);
      continue;
    }
    const fields = contractFields(e, c);
    if (fields.length > 0) {
      out.push(raw("CONTRACT_MISMATCH", "review", [e.employeeId],
        { fields: fields.join(",") }));
    }
  }
  if (missing.length > 0) {
    out.unshift(raw("CONTRACT_FIGURE_MISSING", "info", missing));
  }
  return out;
}

function sifFindings(found: NonNullable<GateInput["sifFindings"]>): Raw[] {
  const seen = new Map<string, Raw>();
  for (const f of found) {
    const code: GateCode = f.severity === "error" ? "WPS_ERROR"
      : "WPS_WARNING";
    const severity: GateSeverity = f.severity === "error" ? "error"
      : WPS_INFO_CODES.includes(f.code) ? "info" : "review";
    const key = `${code}:${f.code}`;
    if (!seen.has(key)) {
      seen.set(key, raw(code, severity, [], { findingCode: f.code }));
    }
  }
  return [...seen.values()];
}

function wps(i: GateInput): Raw[] {
  if (i.wpsSettingsMissing) {
    return [raw("WPS_SETTINGS_MISSING", "error", [])];
  }
  if (i.bankMissing.length > 0) {
    return [raw("WPS_BANK_DETAILS_MISSING", "error", i.bankMissing)];
  }
  return sifFindings(i.sifFindings ?? []);
}

function duplicates(i: GateInput): Raw[] {
  return i.ibanGroups.filter((g) => g.length >= 2).map((g) =>
    raw("DUPLICATE_BANK_ACCOUNT", "review", g));
}

/** Binds a finding to this run's inputs (rule 9). */
export function fingerprintOf(runId: string, inputHash: string, r: Raw)
  : string {
  return sha256Hex(canonicalJson({ runId, inputHash, code: r.code,
    employeeIds: r.employeeIds, detail: r.detail }));
}

/** Every rule of the gate; amounts never reach a finding. */
export function evaluateGate(i: GateInput): { findings: GateFinding[];
  checksNotRun: string[] } {
  const notRun: string[] = [];
  const all = [...variance(i, notRun), ...changedInputs(i), ...pending(i),
    ...contracts(i, notRun), ...wps(i), ...duplicates(i)];
  const acks = new Map(i.acks.map((a) => [a.fingerprint, a]));
  const findings = all.map((r): GateFinding => {
    const fingerprint = fingerprintOf(i.runId, i.inputHash, r);
    const a = r.severity === "review" ? acks.get(fingerprint) : undefined;
    return { ...r, fingerprint, acknowledged: a === undefined ? null
      : { by: a.by, at: a.at } };
  });
  return { findings, checksNotRun: notRun };
}

/** Rule 10: an error blocks; an open review needs review. */
export function gateStatus(findings: GateFinding[]): GateReport["status"] {
  if (findings.some((f) => f.severity === "error")) return "blocked";
  const open = findings.some((f) => f.severity === "review" &&
    f.acknowledged === null);
  return open ? "needs-review" : "clear";
}
