import type {
  PayCorrection,
  PayCorrectionCreate,
  Payslip,
} from "@payroll/contract";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { ownerAudit } from "../audit/owner-audit";
import { openRequest } from "../approvals/requests";
import type { SubjectHandlers } from "../approvals/subjects";
import type { Db } from "../db/db";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { computePayRun, type RunSnapshot } from "../payroll/compute";
import { loadRun, type RunRow } from "../payroll/pay-runs";
import { storePayslips } from "../payroll/payslips";
import { problemsError } from "../payroll/problems";
import {
  openSnapshot,
  sealSnapshot,
  snapshotHash,
} from "../payroll/snapshot";
import { sealerFor } from "../people/employees";
import { diffPayslips, fromComputed, fromWire } from "./diff";
import { fullView, loadCorrection, slipsById } from "./view";

type Ctx = ReqCtx<PayCorrectionCreate, unknown, { id: string }>;

/**
 * Each employee's current payslip for the period: of an approved run
 * (the original or an earlier approved correction), not superseded.
 */
async function currentSlips(ctx: Ctx, run: RunRow, ids: string[])
  : Promise<Payslip[]> {
  const rows = await ctx.tx.query<{ id: string }>(`SELECT p.id
    FROM payslips p JOIN pay_runs r ON r.company_id = p.company_id
      AND r.id = p.pay_run_id
    WHERE p.company_id = $1 AND r.year = $2 AND r.month = $3
      AND r.status = 'approved' AND p.superseded_by IS NULL
      AND p.employee_id = ANY ($4::uuid[])`,
  [ctx.tenant!.companyId, run.year, run.month, ids]);
  return slipsById(ctx.tx, ctx.deps, ctx.tenant!.companyId,
    rows.map((r) => r.id));
}

/** The original snapshot's records for the corrected employees only. */
function correctionSnapshot(s: RunSnapshot, body: PayCorrectionCreate)
  : RunSnapshot {
  const ids = new Set(body.entries.map((e) => e.employeeId));
  const outside = [...ids].filter((id) =>
    !s.employees.some((e) => e.employeeId === id));
  if (outside.length > 0) {
    throw new ApiError("EMPLOYEE_NOT_IN_RUN", undefined,
      { employeeIds: outside });
  }
  // Reimbursements stay as paid, so the net difference is salary only;
  // claims are not linked again (they are never paid twice).
  return { period: s.period, entries: body.entries,
    employees: s.employees.filter((e) => ids.has(e.employeeId)),
    reimbursements: s.reimbursements.filter((r) => ids.has(r.employeeId)) };
}

async function checkOriginal(ctx: Ctx): Promise<RunRow> {
  const run = await loadRun(ctx.tx, ctx.tenant!.companyId, ctx.params.id,
    true);
  if (run.kind === "correction") {
    throw new ApiError("RUN_IS_CORRECTION");
  }
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  const open = await ctx.tx.query(`SELECT 1 FROM pay_run_corrections
    WHERE company_id = $1 AND original_run_id = $2 AND status = 'pending'`,
  [ctx.tenant!.companyId, run.id]);
  if (open.length > 0) throw new ApiError("CORRECTION_OPEN");
  return run;
}

async function byKey(tx: Db, c: string, key: string) {
  const [r] = await tx.query<{ id: string; request_hash: string }>(
    `SELECT c.id, r.request_hash FROM pay_run_corrections c
     JOIN pay_runs r ON r.company_id = c.company_id
       AND r.id = c.correction_run_id
     WHERE c.company_id = $1 AND r.idempotency_key = $2`, [c, key]);
  return r ?? null;
}

const INSERT_RUN = `INSERT INTO pay_runs (id, company_id, year, month,
    status, idempotency_key, request_hash, input_hash, snapshot_enc, gross,
    employee_count, created_by, created_at, changes, reimbursement_total,
    claim_count, pending_claim_count, kind, corrects_run_id)
  VALUES ($1, $2, $3, $4, 'draft', $5, $6, $7, $8, $9, $10, $11, $12, '[]',
    $13, 0, 0, 'correction', $14)`;

async function insertRun(ctx: Ctx, orig: RunRow, key: string,
  hash: string, snap: RunSnapshot, gross: bigint): Promise<string> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const id = deps.newId();
  const mac = (await sealerFor(tx, deps, c)).mac;
  const reimbursed = snap.reimbursements.reduce((n, r) => n + r.amount, 0n);
  await tx.query(INSERT_RUN, [id, c, orig.year, orig.month, key, hash,
    snapshotHash(snap, mac), await sealSnapshot(tx, deps, c, id, snap),
    gross.toString(), snap.employees.length, ctx.user!.id,
    deps.now().toISOString(), reimbursed.toString(), orig.id]);
  return id;
}

async function insertRecord(ctx: Ctx, orig: RunRow, runId: string,
  baseIds: string[]): Promise<string> {
  const c = ctx.tenant!.companyId;
  const id = ctx.deps.newId();
  const s = await sealerFor(ctx.tx, ctx.deps, c, "pay_run_corrections");
  await ctx.tx.query(`INSERT INTO pay_run_corrections (id, company_id,
      original_run_id, correction_run_id, category, reason_enc,
      employee_ids, base_payslip_ids, status, created_by, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7::uuid[], $8::uuid[], 'pending', $9,
      $10)`, [id, c, orig.id, runId, ctx.body.category,
    s.seal("reason_enc", id, ctx.body.reason),
    `{${ctx.body.entries.map((e) => e.employeeId).join(",")}}`,
    `{${baseIds.join(",")}}`, ctx.user!.id, ctx.deps.now().toISOString()]);
  return id;
}

/** POST /v1/pay-runs/{id}/corrections (idempotent on the key). */
export async function createCorrection(ctx: Ctx, key: string,
  handlers: SubjectHandlers): Promise<Reply> {
  const { tx, deps, body } = ctx;
  const c = ctx.tenant!.companyId;
  const hash = sha256Hex(canonicalJson({ runId: ctx.params.id, body }));
  const prior = await byKey(tx, c, key);
  if (prior !== null) {
    if (prior.request_hash !== hash) {
      throw new ApiError("IDEMPOTENCY_KEY_REUSED");
    }
    return new Reply(200, await fullView(tx, deps, c,
      await loadCorrection(tx, c, prior.id)));
  }
  const orig = await checkOriginal(ctx);
  const snap = correctionSnapshot(await openSnapshot(tx, deps, c, orig.id,
    orig.snapshot_enc), body);
  const out = computePayRun(snap);
  if (out.problems.length > 0) throw problemsError(out.problems);
  const base = await currentSlips(ctx, orig, snap.employees.map((e) =>
    e.employeeId));
  const diff = diffPayslips(base.map(fromWire), out.payslips.map(
    fromComputed));
  if (diff.unchanged.length > 0) {
    throw new ApiError("CORRECTION_NO_CHANGE", undefined,
      { employeeIds: diff.unchanged });
  }
  const runId = await insertRun(ctx, orig, key, hash, snap, out.gross);
  await storePayslips(tx, deps, c, runId, out.payslips);
  const id = await insertRecord(ctx, orig, runId, base.map((p) => p.id));
  const approval = await openRequest(ctx, handlers, "pay-run-correction",
    id, ctx.user!.id);
  await tx.query(`UPDATE pay_run_corrections SET approval_id = $3
    WHERE company_id = $1 AND id = $2`, [c, id, approval.id]);
  await ownerAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "correction.created",
    entityType: "pay-run-correction", entityId: id,
    data: { originalRunId: orig.id, category: body.category,
      employeeCount: snap.employees.length } });
  return new Reply(201, await fullView(tx, deps, c,
    await loadCorrection(tx, c, id)) satisfies PayCorrection);
}
