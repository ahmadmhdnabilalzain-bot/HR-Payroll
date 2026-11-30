import type {
  PayRunCreate,
  PayRunProblem,
  Period,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { claimsForNewRun, claimsOfRun } from "../expenses/run-claims";
import { listEmployees, sealerFor } from "../people/employees";
import { wpsRouteOf } from "../tenant/wps-route";
import { inPeriod, type RunSnapshot, type SnapshotEmployee } from "./compute";
import { inputsAsOf } from "./cutoff";
import { DEFAULT_POLICY, type FrozenPolicy } from "./policy";
import { problemsError } from "./problems";
import { loadSettlementInFile } from "./leaver-settings";
import { loadPolicy } from "./policy-store";
import { loadRunInputs } from "./run-load-inputs";
import { EMPTY_INPUTS } from "./run-types";

/**
 * Which approved claims a snapshot pays: for a new run, the approved
 * unlinked ones (minus exclusions); for a stored run, its linked ones.
 */
export type ClaimSource = { newRun: true } |
  { runId: string; asOf: string | null };

/**
 * What a new run reads its inputs as of (see `inputsAsOf`): the moment
 * this month was first calculated is read from the runs of the month.
 */
async function newRunAsOf(tx: Db, deps: HandlerDeps, companyId: string,
  p: Period, policy: FrozenPolicy): Promise<string> {
  const [r] = await tx.query<{ first: string | Date | null }>(
    `SELECT min(created_at) AS first FROM pay_runs WHERE company_id = $1
     AND year = $2 AND month = $3`, [companyId, p.year, p.month]);
  return inputsAsOf(deps.now(), p, policy.cutoffDay,
    r?.first == null ? null : new Date(r.first));
}

/**
 * Everything a run's arithmetic depends on, read in the request's
 * transaction: in-period employees with their recurring components
 * (salary version), the engine's inputs for each (approved leave,
 * timesheet overtime, pay terms, deductions and loans: run-load.ts),
 * the tenant's salary-file route, and the approved expense claims it
 * reimburses.
 */
export async function buildSnapshot(tx: Db, deps: HandlerDeps,
  companyId: string, body: PayRunCreate, source: ClaimSource)
  : Promise<RunSnapshot> {
  // Share-lock every employee row (fixed order): salary, bank and leave
  // decision writes (which lock the employee row) wait for this run's
  // create or approval to commit, so the snapshot is never stale.
  await tx.query(`SELECT id FROM employees WHERE company_id = $1
    ORDER BY id FOR SHARE`, [companyId]);
  const rows = await listEmployees(tx, deps, companyId);
  const employees: SnapshotEmployee[] = [];
  const unreadable: PayRunProblem[] = [];
  for (const r of rows) {
    const e: SnapshotEmployee = { employeeId: r.id, name: r.fullName,
      joiningDate: r.joiningDate, lastWorkingDate: r.lastWorkingDate,
      workerClass: r.workerClass, salaryVersion: r.salaryVersion,
      components: (r.salary ?? []).map((c) => ({ code: c.code,
        label: c.label, amount: c.amount, sifBucket: c.sifBucket })),
      unpaidLeaveDays: 0,
      bank: r.bank === null ? null
        : { routingCode: r.bank.routingCode, iban: r.bank.iban },
      labourPersonId: r.labourPersonId };
    if (!inPeriod(e, body.period)) continue;
    if (r.unreadable.length > 0) {
      unreadable.push({ employeeId: r.id, code: "EMPLOYEE_DATA_UNREADABLE",
        missing: [...r.unreadable] });
    }
    employees.push(e);
  }
  if (unreadable.length > 0) throw problemsError(unreadable);
  const policy = await loadPolicy(tx, companyId);
  const asOf = "runId" in source ? source.asOf
    : await newRunAsOf(tx, deps, companyId, body.period, policy);
  const loaded = await loadRunInputs(tx, deps, companyId, body.period,
    employees.map((e) => ({ id: e.employeeId, joiningDate: e.joiningDate,
      lastWorkingDate: e.lastWorkingDate })), policy, asOf);
  for (const e of employees) {
    e.inputs = loaded.byEmployee.get(e.employeeId)!;
    e.unpaidLeaveDays = e.inputs.absences.filter((a) =>
      a.kind === "unpaid").length;
  }
  const ids = employees.map((e) => e.employeeId);
  const reimbursements = "runId" in source
    ? await claimsOfRun(tx, companyId, source.runId)
    : await claimsForNewRun(tx, companyId, ids, body.excludeClaimIds ?? []);
  return { period: body.period, employees, entries: body.entries,
    reimbursements, timeInputs: loaded.timeInputs,
    wpsRoute: await wpsRouteOf(tx, companyId),
    policy, ...(asOf === null ? {} : { inputsAsOf: asOf }),
    ...(await loadSettlementInFile(tx, companyId)
      ? { settlementInFile: true as const } : {}) };
}

/** Keyed fingerprint under the company key (`Sealer.mac`). */
export type Mac = (label: string, data: string) => string;

/**
 * sha256 of the canonical JSON (bigint as a string). The IBAN and the
 * labour person id enter only as keyed fingerprints: the hash is
 * stored in clear and must not let a dump guess them.
 */
export function snapshotHash(s: RunSnapshot, mac: Mac): string {
  const view = { ...s, employees: s.employees.map((e) => ({ ...e,
    bank: e.bank === null ? null : { routingCode: e.bank.routingCode,
      iban: mac("iban", e.bank.iban) },
    labourPersonId: e.labourPersonId === null ? null
      : mac("labour", e.labourPersonId) })) };
  return sha256Hex(canonicalJson(view));
}

export async function sealSnapshot(tx: Db, deps: HandlerDeps,
  companyId: string, runId: string, s: RunSnapshot): Promise<string> {
  const sealer = await sealerFor(tx, deps, companyId, "pay_runs");
  return sealer.seal("snapshot_enc", runId, canonicalJson(s))!;
}

export async function openSnapshot(tx: Db, deps: HandlerDeps,
  companyId: string, runId: string, cipher: string): Promise<RunSnapshot> {
  const sealer = await sealerFor(tx, deps, companyId, "pay_runs");
  const s = JSON.parse(sealer.open("snapshot_enc", runId, cipher)!) as
    RunSnapshot;
  for (const e of s.employees) {
    for (const c of e.components) c.amount = fils(BigInt(c.amount));
    // A snapshot sealed before computation has no inputs: read empty.
    e.inputs = { ...EMPTY_INPUTS, ...e.inputs };
    for (const d of e.inputs.deductions) d.amount = fils(BigInt(d.amount));
    for (const l of e.inputs.loans) {
      l.instalment = fils(BigInt(l.instalment));
      l.balance = fils(BigInt(l.balance));
    }
  }
  // A snapshot sealed before the newer settings read them as defaults.
  if (s.policy !== undefined) s.policy = { ...DEFAULT_POLICY, ...s.policy };
  s.reimbursements = (s.reimbursements ?? []).map((r) => ({ ...r,
    amount: fils(BigInt(r.amount)) }));
  return s;
}
