import {
  RECOVERY_NOTE,
  type PayCorrection,
  type PayCorrectionSummary,
  type Payslip,
} from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import { viewFor } from "../approvals/requests";
import type { Db } from "../db/db";
import { toMoney, toSignedMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import { sealerFor } from "../people/employees";
import { diffPayslips, fromWire, type DiffRow } from "./diff";

/** A stored correction record (the reason is sealed). */
export interface CorrectionRowDb {
  id: string;
  original_run_id: string;
  correction_run_id: string;
  category: PayCorrection["category"];
  reason_enc: string;
  base_payslip_ids: string[];
  status: PayCorrection["status"];
  approval_id: string | null;
  created_by: string;
  created_at: string;
  closed_at: string | null;
  year: number;
  month: number;
}

export const CORRECTION_SELECT = `SELECT c.id, c.original_run_id,
    c.correction_run_id, c.category, c.reason_enc,
    array_to_json(c.base_payslip_ids) AS base_payslip_ids, c.status,
    c.approval_id, c.created_by, c.created_at, c.closed_at, r.year, r.month
  FROM pay_run_corrections c JOIN pay_runs r
    ON r.company_id = c.company_id AND r.id = c.correction_run_id`;

export async function loadCorrection(tx: Db, c: string, id: string,
  lock = false): Promise<CorrectionRowDb> {
  const [r] = await tx.query<CorrectionRowDb>(`${CORRECTION_SELECT}
    WHERE c.company_id = $1 AND c.id = $2 ${lock ? "FOR UPDATE OF c" : ""}`,
  [c, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** Decrypted payslips by id (any run of the company). */
export async function slipsById(tx: Db, deps: HandlerDeps, c: string,
  ids: string[]): Promise<Payslip[]> {
  const rows = await tx.query<{ id: string; body_enc: string }>(
    `SELECT id, body_enc FROM payslips WHERE company_id = $1
       AND id = ANY ($2::uuid[]) ORDER BY id`, [c, ids]);
  const s = await sealerFor(tx, deps, c, "payslips");
  return rows.map((r) => JSON.parse(s.open("body_enc", r.id,
    r.body_enc)!) as Payslip);
}

export async function slipsOfRun(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<Payslip[]> {
  const rows = await tx.query<{ id: string }>(
    "SELECT id FROM payslips WHERE company_id = $1 AND pay_run_id = $2",
    [c, runId]);
  return slipsById(tx, deps, c, rows.map((r) => r.id));
}

/** The diff of a stored correction, recomputed from its payslips. */
export async function correctionDiff(tx: Db, deps: HandlerDeps, c: string,
  r: CorrectionRowDb): Promise<DiffRow[]> {
  const base = await slipsById(tx, deps, c, r.base_payslip_ids);
  const after = await slipsOfRun(tx, deps, c, r.correction_run_id);
  return diffPayslips(base.map(fromWire), after.map(fromWire)).rows;
}

const sum = (xs: Fils[]) => fils(xs.reduce((n, x) => n + x, 0n));

function totals(rows: DiffRow[]) {
  const net = rows.map((x) => fils(x.after.net - x.before.net));
  return { grossDelta: toSignedMoney(sum(rows.map((x) =>
    fils(x.after.gross - x.before.gross)))),
  netDelta: toSignedMoney(sum(net)),
  overpaymentCount: net.filter((d) => d < 0n).length };
}

export function rowOut(x: DiffRow): PayCorrection["rows"][number] {
  return { employeeId: x.employeeId, employeeName: x.employeeName,
    before: { gross: toMoney(x.before.gross), net: toMoney(x.before.net) },
    after: { gross: toMoney(x.after.gross), net: toMoney(x.after.net) },
    delta: { gross: toSignedMoney(fils(x.after.gross - x.before.gross)),
      net: toSignedMoney(fils(x.after.net - x.before.net)) },
    lines: x.lines.map((l) => ({ code: l.code,
      before: l.before === null ? null : toMoney(l.before),
      after: l.after === null ? null : toMoney(l.after),
      delta: toSignedMoney(l.delta) })),
    settlementDelta: x.settlementDelta === null ? null
      : toSignedMoney(x.settlementDelta) };
}

export async function summaryOf(tx: Db, deps: HandlerDeps, c: string,
  r: CorrectionRowDb, rows?: DiffRow[]): Promise<PayCorrectionSummary> {
  const diff = rows ?? await correctionDiff(tx, deps, c, r);
  return { id: r.id, originalRunId: r.original_run_id,
    correctionRunId: r.correction_run_id,
    period: { year: r.year, month: r.month }, category: r.category,
    status: r.status, approval: r.approval_id === null ? null
      : await viewFor(tx, c, r.approval_id),
    totals: totals(diff), recoveryNote: RECOVERY_NOTE,
    createdBy: r.created_by, createdAt: r.created_at,
    closedAt: r.closed_at };
}

export async function fullView(tx: Db, deps: HandlerDeps, c: string,
  r: CorrectionRowDb): Promise<PayCorrection> {
  const diff = await correctionDiff(tx, deps, c, r);
  const s = await sealerFor(tx, deps, c, "pay_run_corrections");
  return { ...(await summaryOf(tx, deps, c, r, diff)),
    reason: s.open("reason_enc", r.id, r.reason_enc)!,
    rows: diff.map(rowOut) };
}

/** Sum of absolute net differences (the approval summary total). */
export function absNetTotal(rows: DiffRow[]): Fils {
  return sum(rows.map((x) => {
    const d = x.after.net - x.before.net;
    return fils(d < 0n ? -d : d);
  }));
}
