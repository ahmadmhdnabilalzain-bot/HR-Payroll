import type {
  BankDetails,
  EmployeeCreate,
  LeaveAdjustmentCreate,
  SalaryUpdate,
} from "@payroll/contract";
import { appendAudit, type AuditData } from "../audit/audit";
import type { ReqCtx } from "../http/context";
import {
  createEmployee,
  setSalary,
  updateEmployee,
  type EmployeePatch,
} from "../people/employee-actions";
import { saveBank } from "../people/employee-writes";
import { addLeaveAdjustment } from "../routes/leave";
import { insertImportedAttendance, type ImportedDay } from
  "./apply-attendance";

const company = (ctx: ReqCtx) => ctx.tenant!.companyId;

async function audit(ctx: ReqCtx, action: string, id: string,
  data: AuditData): Promise<void> {
  await appendAudit(ctx.tx, { companyId: company(ctx),
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "employee", entityId: id, data });
}

/** PUT /v1/employees/{id}/bank as a service (its Plan 3 audit event). */
async function setBank(ctx: ReqCtx, id: string, b: BankDetails) {
  await saveBank(ctx.tx, ctx.deps, company(ctx), id, b);
  await audit(ctx, "employee.bank.updated", id,
    { changed: ["routingCode", "iban"] });
}

/** Rollback to "no bank details" (the state before the import). */
async function clearBank(ctx: ReqCtx, id: string) {
  await ctx.tx.query(
    `UPDATE employees SET iban_enc = NULL, bank_version = bank_version + 1
     WHERE company_id = $1 AND id = $2`, [company(ctx), id]);
  await audit(ctx, "employee.bank.updated", id,
    { changed: ["routingCode", "iban"] });
}

/** Rollback to "no salary" (the state before the import). */
async function clearSalary(ctx: ReqCtx, id: string) {
  const [r] = await ctx.tx.query<{ v: number }>(
    `UPDATE employees SET salary_enc = NULL,
       salary_version = salary_version + 1
     WHERE company_id = $1 AND id = $2 RETURNING salary_version AS v`,
    [company(ctx), id]);
  await audit(ctx, "employee.salary.updated", id, { version: Number(r!.v) });
}

/**
 * The Plan 3 services an import calls, each writing its own audit
 * event, as one object so a test can make one of them fail
 * (`commit_all_or_nothing`). Never call the tables directly elsewhere.
 */
export const IMPORT_SERVICES = {
  createEmployee: (ctx: ReqCtx, body: EmployeeCreate) =>
    createEmployee(ctx, body),
  updateEmployee: (ctx: ReqCtx, id: string, patch: EmployeePatch) =>
    updateEmployee(ctx, id, patch),
  setSalary: (ctx: ReqCtx, id: string, body: SalaryUpdate) =>
    setSalary(ctx, id, body),
  setBank,
  clearBank,
  clearSalary,
  addLeaveAdjustment: (ctx: ReqCtx, body: LeaveAdjustmentCreate) =>
    addLeaveAdjustment(ctx, body),
  insertAttendance: (ctx: ReqCtx, day: ImportedDay) =>
    insertImportedAttendance(ctx, day),
};
