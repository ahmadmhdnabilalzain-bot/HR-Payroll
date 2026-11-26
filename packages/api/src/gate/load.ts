import type { Period } from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import type { Db } from "../db/db";
import { parseAed } from "../db/money";
import type { HandlerDeps } from "../deps";
import { pendingClaimCount } from "../expenses/run-claims";
import { unpaidLeaveDaysIn } from "../leave/balances";
import { periodBounds } from "../leave/days";
import { listEmployees, type EmployeeRow } from "../people/employees";
import {
  computePayRun,
  type RunSnapshot,
  type SnapshotEmployee,
} from "../payroll/compute";
import { loadRun, type RunRow } from "../payroll/pay-runs";
import { slipsById } from "../corrections/view";
import { openSnapshot } from "../payroll/snapshot";
import type { GateInput } from "./checks";
import { loadContracts } from "./contracts";
import { sifDryRun } from "./sif-dry-run";
import type { GateEmployee } from "./variance";

const sumOf = (xs: { amount: Fils }[]) =>
  fils(xs.reduce((n, x) => n + x.amount, 0n));

function gateEmployee(e: SnapshotEmployee, s: RunSnapshot,
  gross: Fils, live: EmployeeRow | undefined, unpaidNow: number)
  : GateEmployee {
  const { first, last } = periodBounds(s.period);
  const entry = s.entries.find((x) => x.employeeId === e.employeeId);
  return { employeeId: e.employeeId, salaryVersion: e.salaryVersion,
    currentSalaryVersion: live?.salaryVersion ?? e.salaryVersion,
    joiner: e.joiningDate > first,
    leaver: e.lastWorkingDate !== null && e.lastWorkingDate <= last,
    unpaidLeaveDays: e.unpaidLeaveDays, currentUnpaidLeaveDays: unpaidNow,
    gross,
    recurringBasic: sumOf(e.components.filter((c) => c.code === "basic")),
    recurringTotal: sumOf(e.components),
    overrideCodes: (entry?.componentOverrides ?? []).map((o) => o.code),
    oneOffCodes: (entry?.oneOffs ?? []).map((o) => o.code) };
}

function previousPeriod(p: Period): Period {
  return p.month === 1 ? { year: p.year - 1, month: 12 }
    : { year: p.year, month: p.month - 1 };
}

/** The approved regular run of the month before, as gross per person. */
async function previousRun(tx: Db, deps: HandlerDeps, c: string,
  p: Period): Promise<GateInput["previous"]> {
  const prev = previousPeriod(p);
  const [r] = await tx.query<RunRow>(`SELECT * FROM pay_runs
    WHERE company_id = $1 AND year = $2 AND month = $3
      AND status = 'approved' AND kind = 'regular'`,
  [c, prev.year, prev.month]);
  if (r === undefined) return null;
  const snap = await openSnapshot(tx, deps, c, r.id, r.snapshot_enc);
  const version = new Map(snap.employees.map((e) =>
    [e.employeeId, e.salaryVersion]));
  const slips = await currentSlips(tx, deps, c, prev);
  return slips.map((s) => ({ employeeId: s.employeeId,
    gross: parseAed(s.gross), salaryVersion: version.get(s.employeeId) ?? 0 }));
}

/**
 * Each employee's current payslip of a period (the original, or the
 * one an approved correction put in its place), so a corrected month
 * is compared at what was finally paid.
 */
async function currentSlips(tx: Db, deps: HandlerDeps, c: string,
  p: Period) {
  const rows = await tx.query<{ id: string }>(`SELECT p.id FROM payslips p
    JOIN pay_runs r ON r.company_id = p.company_id AND r.id = p.pay_run_id
    WHERE p.company_id = $1 AND r.year = $2 AND r.month = $3
      AND r.status = 'approved' AND p.superseded_by IS NULL`,
  [c, p.year, p.month]);
  return slipsById(tx, deps, c, rows.map((r) => r.id));
}

async function pendingLeave(tx: Db, c: string, p: Period) {
  const { first, last } = periodBounds(p);
  return tx.query<{ employeeId: string }>(
    `SELECT DISTINCT employee_id AS "employeeId" FROM leave_requests
     WHERE company_id = $1 AND status = 'pending'
       AND start_date <= $3 AND end_date >= $2`, [c, first, last]);
}

/** Employee ids grouped by equal IBAN; the IBANs never leave here. */
function ibanGroups(s: RunSnapshot): string[][] {
  const by = new Map<string, string[]>();
  for (const e of s.employees) {
    if (e.bank === null) continue;
    by.set(e.bank.iban, [...(by.get(e.bank.iban) ?? []), e.employeeId]);
  }
  return [...by.values()].map((g) => g.sort());
}

/** In scope for the period now, but not in the run's snapshot. */
function addedAfterRun(s: RunSnapshot, live: EmployeeRow[]): string[] {
  const inRun = new Set(s.employees.map((e) => e.employeeId));
  const { first, last } = periodBounds(s.period);
  return live.filter((e) => !inRun.has(e.id) && e.joiningDate <= last &&
    (e.lastWorkingDate === null || e.lastWorkingDate >= first))
    .map((e) => e.id);
}

async function employeesOf(tx: Db, deps: HandlerDeps, c: string,
  s: RunSnapshot, live: Map<string, EmployeeRow>) {
  const gross = new Map(computePayRun(s).payslips.map((p) =>
    [p.employeeId, p.gross]));
  const out: GateEmployee[] = [];
  for (const e of s.employees) {
    const unpaid = await unpaidLeaveDaysIn(tx, c, e.employeeId, s.period);
    out.push(gateEmployee(e, s, gross.get(e.employeeId) ?? fils(0n),
      live.get(e.employeeId), unpaid));
  }
  return out;
}

async function acksOf(tx: Db, c: string, runId: string) {
  return tx.query<{ fingerprint: string; by: string; at: string }>(
    `SELECT fingerprint, acknowledged_by AS by, acknowledged_at AS at
     FROM gate_acknowledgements WHERE company_id = $1 AND run_id = $2`,
    [c, runId]);
}

/** Everything the gate checks, read in the request's transaction. */
export async function loadGateInput(tx: Db, deps: HandlerDeps,
  companyId: string, runId: string): Promise<GateInput> {
  const run = await loadRun(tx, companyId, runId);
  const s = await openSnapshot(tx, deps, companyId, run.id,
    run.snapshot_enc);
  const rows = await listEmployees(tx, deps, companyId);
  const live = new Map(rows.map((r) => [r.id, r]));
  const current = await employeesOf(tx, deps, companyId, s, live);
  const ids = current.map((e) => e.employeeId);
  return { runId, inputHash: run.input_hash, current,
    previous: await previousRun(tx, deps, companyId, s.period),
    addedAfterRun: addedAfterRun(s, rows),
    ...(await sifDryRun(tx, deps, companyId, run, s)),
    pendingLeave: await pendingLeave(tx, companyId, s.period),
    pendingClaimCount: await pendingClaimCount(tx, companyId, ids),
    contracts: await loadContracts(tx, deps, companyId, s.period, ids),
    ibanGroups: ibanGroups(s), acks: await acksOf(tx, companyId, runId) };
}
