import type { CommitRequest, ImportBatch } from "@payroll/contract";
import type { Fils } from "@payroll/engine";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadEmployee } from "../people/employees";
import {
  applyEmployee,
  applyManagers,
  atRow,
  notSelf,
  type EmployeeApply,
} from "./apply-employees";
import { IMPORT_SERVICES as S } from "./apply-services";
import {
  importAudit,
  loadBatch,
  toBatch,
  type BatchRow,
} from "./batches";
import { countsOf, runValidation } from "./dry-run";
import { stampVersions, writeImportRow } from "./import-rows";
import type { ImportRefs } from "./refs";
import type { PlannedRow } from "./validate";

type CommitCtx = ReqCtx<CommitRequest, unknown, { id: string }>;

const SEALED_FIELDS = ["bankRoutingCode", "iban"];

/** Salary and bank writes need an MFA session, as Plan 3's routes do. */
function needsMfa(b: BatchRow): boolean {
  return b.kind === "salaries" || (b.kind === "employees" &&
    SEALED_FIELDS.some((k) => b.mapping?.[k] !== undefined));
}

function checkCommittable(ctx: ReqCtx, b: BatchRow): void {
  if (b.status === "committed") {
    throw new ApiError("IMPORT_NOT_VALIDATED",
      "This import is already committed.");
  }
  if (b.status !== "validated") throw new ApiError("IMPORT_NOT_VALIDATED");
  if (b.kind === "payroll-results") {
    throw new ApiError("IMPORT_KIND_NOT_COMMITTABLE",
      "Payroll results are compared in a parallel run, never applied.");
  }
  if (needsMfa(b) && !ctx.session!.mfa) throw new ApiError("MFA_REQUIRED");
}

async function salary(ctx: ReqCtx, batchId: string, p: PlannedRow) {
  const id = p.entityId!;
  notSelf(ctx, id);
  const stored = await loadEmployee(ctx.tx, ctx.deps,
    ctx.tenant!.companyId, id);
  await S.setSalary(ctx, id, { components: p.components!.map((c) => ({
    code: c.code, label: c.label, labelAr: null,
    amount: toMoney(c.amount as Fils),
    sifBucket: c.sifBucket as never })) });
  await writeImportRow(ctx, batchId, { row: p.row, type: "salary",
    entityId: id, action: "update", before: stored.salary === null ? null
      : stored.salary.map((c) => ({ ...c, amount: toMoney(c.amount) })) });
}

async function leave(ctx: ReqCtx, batchId: string, p: PlannedRow,
  refs: ImportRefs) {
  if (p.action === "skip") {
    return writeImportRow(ctx, batchId, { row: p.row,
      type: "leave-adjustment", entityId: null, action: "skip" });
  }
  const typeId = refs.leaveTypes.get(String(p.values.leaveTypeName)
    .toLowerCase())!.id;
  const a = await S.addLeaveAdjustment(ctx, { employeeId: p.entityId!,
    leaveTypeId: typeId, year: Number(p.values.year), days: p.delta!,
    reason: `Opening balance import ${batchId}` });
  await ctx.tx.query(
    `UPDATE leave_adjustments SET import_batch_id = $3
     WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, a.id, batchId]);
  await writeImportRow(ctx, batchId, { row: p.row,
    type: "leave-adjustment", entityId: a.id, action: "create" });
}

async function attendance(ctx: ReqCtx, batchId: string, p: PlannedRow) {
  if (p.action === "skip") {
    return writeImportRow(ctx, batchId, { row: p.row, type: "attendance",
      entityId: null, action: "skip" });
  }
  const id = await S.insertAttendance(ctx, { batchId,
    employeeId: p.entityId!, date: String(p.values.date),
    clockIn: String(p.values.clockIn), clockOut: String(p.values.clockOut),
    note: typeof p.values.note === "string" ? p.values.note : null });
  await writeImportRow(ctx, batchId, { row: p.row, type: "attendance",
    entityId: id, action: "create" });
}

async function applyPlan(ctx: ReqCtx, b: BatchRow, plan: PlannedRow[],
  refs: ImportRefs): Promise<void> {
  const emp: EmployeeApply = { ctx, batchId: b.id, refs,
    created: new Map(), managers: [] };
  for (const p of plan) {
    await atRow(p.row, async () => {
      if (b.kind === "employees") await applyEmployee(emp, p);
      else if (b.kind === "salaries") await salary(ctx, b.id, p);
      else if (b.kind === "leave-balances") await leave(ctx, b.id, p, refs);
      else await attendance(ctx, b.id, p);
    });
  }
  if (b.kind === "employees") await applyManagers(emp);
  await stampVersions(ctx, b.id);
}

/**
 * POST /v1/imports/{id}/commit: re-validates against current data, then
 * applies every planned row through the Plan 3 services in the one
 * request transaction (all rows or none, Ruling 9).
 */
export async function commitImport(ctx: CommitCtx): Promise<ImportBatch> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.params.id, true);
  checkCommittable(ctx, b);
  const { v, hash, refs } = await runValidation(ctx, b);
  if (hash !== ctx.body.planHash || hash !== b.plan_hash ||
    countsOf(v).error > 0) {
    throw new ApiError("IMPORT_PLAN_CHANGED",
      "The data changed since the check. Check the file again.");
  }
  await applyPlan(ctx, b, v.plan, refs);
  const [row] = await ctx.tx.query<BatchRow>(
    `UPDATE import_batches SET status = 'committed', committed_by = $3,
       committed_at = $4 WHERE company_id = $1 AND id = $2 RETURNING *`,
    [c, b.id, ctx.user!.id, ctx.deps.now().toISOString()]);
  const n = (a: string) => v.plan.filter((p) => p.action === a).length;
  await importAudit(ctx, "import.committed", b.id, { batchId: b.id,
    importKind: b.kind, createdCount: n("create"),
    updatedCount: n("update"), skippedCount: n("skip") });
  return toBatch(row!);
}

/** POST /v1/imports/{id}/discard: before commit only. */
export async function discardImport(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<ImportBatch> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.params.id, true);
  if (!["uploaded", "mapped", "validated"].includes(b.status)) {
    throw new ApiError("IMPORT_NOT_EDITABLE");
  }
  const [row] = await ctx.tx.query<BatchRow>(
    `UPDATE import_batches SET status = 'discarded'
     WHERE company_id = $1 AND id = $2 RETURNING *`, [c, b.id]);
  await importAudit(ctx, "import.discarded", b.id, { batchId: b.id });
  return toBatch(row!);
}
