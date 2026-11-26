import type {
  BankDetails,
  ImportBatch,
  ImportReport,
  RollbackRequest,
  SalaryComponent,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import type { EmployeePatch } from "../people/employee-actions";
import { IMPORT_SERVICES as S } from "./apply-services";
import {
  importAudit,
  loadBatch,
  toBatch,
  type BatchRow,
} from "./batches";
import {
  inUseBlockers,
  rollbackBlockers,
  stateBlockers,
} from "./blockers";
import { beforeOf, importRows, type ImportRowRow } from "./import-rows";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

interface Tally {
  restored: number;
  reversed: number;
}

async function restoreOne(ctx: ReqCtx, b: BatchRow, r: ImportRowRow,
  t: Tally): Promise<void> {
  const id = r.entity_id!;
  if (r.entity_type === "employee") {
    const before = await beforeOf<EmployeePatch>(ctx, b.id, r);
    if (Object.keys(before).length > 0) {
      await S.updateEmployee(ctx, id, before);
    }
  } else if (r.entity_type === "bank") {
    const before = await beforeOf<BankDetails | null>(ctx, b.id, r);
    await (before === null ? S.clearBank(ctx, id)
      : S.setBank(ctx, id, before));
  } else if (r.entity_type === "salary") {
    const before = await beforeOf<SalaryComponent[] | null>(ctx, b.id, r);
    await (before === null ? S.clearSalary(ctx, id)
      : S.setSalary(ctx, id, { components: before }));
  }
  t.restored += 1;
}

async function reverseLeave(ctx: ReqCtx, b: BatchRow, r: ImportRowRow,
  t: Tally): Promise<void> {
  const [a] = await ctx.tx.query<{ employee_id: string;
    leave_type_id: string; year: number; days: number }>(
    `SELECT employee_id, leave_type_id, year, days FROM leave_adjustments
     WHERE company_id = $1 AND id = $2`, [ctx.tenant!.companyId,
      r.entity_id]);
  await S.addLeaveAdjustment(ctx, { employeeId: a!.employee_id,
    leaveTypeId: a!.leave_type_id, year: a!.year, days: -a!.days,
    reason: `Rollback of import ${b.id}` });
  t.reversed += 1;
}

/** Updates restored and leave reversed, in reverse row order. */
async function compensate(ctx: ReqCtx, b: BatchRow): Promise<Tally> {
  const t: Tally = { restored: 0, reversed: 0 };
  const rows = (await importRows(ctx, b.id)).reverse();
  const created = new Set(rows.filter((r) => r.entity_type === "employee"
    && r.action === "create").map((r) => r.entity_id));
  for (const r of rows) {
    if (r.action === "skip" || created.has(r.entity_id)) continue;
    if (r.entity_type === "leave-adjustment") {
      await reverseLeave(ctx, b, r, t);
    } else if (r.action === "update") await restoreOne(ctx, b, r, t);
  }
  return t;
}

function refuseIf(blockers: { code: string }[]): void {
  if (blockers.length === 0) return;
  throw new ApiError("IMPORT_ROLLBACK_BLOCKED",
    "This import cannot be rolled back; nothing was changed.",
    { blockers: [...new Set(blockers.map((x) => x.code))] });
}

/**
 * POST /v1/imports/{id}/rollback (owner, MFA): refused with the
 * blockers named, else compensating writes through the services and
 * `import_undo_created` for created rows, in this one transaction.
 */
export async function rollbackImport(ctx: IdCtx<RollbackRequest>)
  : Promise<ImportBatch> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.params.id, true);
  if (b.status !== "committed") throw new ApiError("IMPORT_NOT_COMMITTED");
  refuseIf(await stateBlockers(ctx.tx, c, b));
  const t = await compensate(ctx, b);
  // After the compensating writes (one transaction: a refusal here
  // undoes them too).
  refuseIf(await inUseBlockers(ctx.tx, c, b));
  const [u] = await ctx.tx.query<{ n: number }>(
    "SELECT import_undo_created($1) AS n", [b.id]);
  const [row] = await ctx.tx.query<BatchRow>(
    `UPDATE import_batches SET status = 'rolled-back', rolled_back_by = $3,
       rolled_back_at = $4, rollback_reason = $5
     WHERE company_id = $1 AND id = $2 RETURNING *`,
    [c, b.id, ctx.user!.id, ctx.deps.now().toISOString(), ctx.body.reason]);
  await importAudit(ctx, "import.rolled-back", b.id, { batchId: b.id,
    restoredCount: t.restored, reversedCount: t.reversed,
    removedCount: Number(u!.n) });
  return toBatch(row!);
}

/** GET /v1/imports/{id}/report: rows and ids, never values. */
export async function importReport(ctx: IdCtx): Promise<ImportReport> {
  const c = ctx.tenant!.companyId;
  const b = await loadBatch(ctx.tx, c, ctx.params.id);
  const rows = await importRows(ctx, b.id);
  const blockers = b.status === "committed"
    ? await rollbackBlockers(ctx.tx, c, b) : [];
  return { batch: toBatch(b), rows: rows.map((r) => ({ row: r.row,
    action: r.action, entityType: r.entity_type, entityId: r.entity_id })),
  rollback: { possible: b.status === "committed" && blockers.length === 0,
    blockers } };
}
