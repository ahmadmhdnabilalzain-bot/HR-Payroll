import type { EmployeeCreate } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import type { EmployeePatch } from "../people/employee-actions";
import { loadEmployee, type EmployeeRow } from "../people/employees";
import { IMPORT_SERVICES as S } from "./apply-services";
import { writeImportRow } from "./import-rows";
import type { ImportRefs } from "./refs";
import type { PlannedRow } from "./validate";

/** Import field to `EmployeeCreate` key, for the plain fields. */
const DIRECT = ["fullName", "fullNameAr", "email", "jobTitle",
  "nationality", "workerClass", "joiningDate", "labourPersonId",
  "emiratesIdNumber"] as const;

type Direct = typeof DIRECT[number];

export interface EmployeeApply {
  ctx: ReqCtx;
  batchId: string;
  refs: ImportRefs;
  /** Numbers created by this batch, to their new ids (pass 2). */
  created: Map<string, string>;
  /** Rows whose manager pass 2 sets, with the manager number. */
  managers: { row: number; id: string; number: string }[];
}

/** Rethrows a service's ApiError as IMPORT_APPLY_FAILED for the row. */
export async function atRow<T>(row: number, fn: () => Promise<T>)
  : Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    throw new ApiError("IMPORT_APPLY_FAILED",
      `Row ${row} could not be applied; nothing was imported.`,
      { row: String(row), code: e.code });
  }
}

/** Salary and bank writes on oneself: owners only (as Plan 3). */
export function notSelf(ctx: ReqCtx, employeeId: string): void {
  const t = ctx.tenant!;
  if (t.employeeId === employeeId && t.role !== "owner") {
    throw new ApiError("SOD_VIOLATION");
  }
}

function patchOf(a: EmployeeApply, v: PlannedRow["values"])
  : EmployeePatch {
  const out: EmployeePatch = {};
  for (const k of DIRECT) {
    if (v[k] !== null && v[k] !== undefined) {
      (out as Record<Direct, unknown>)[k] = String(v[k]);
    }
  }
  const dept = v.departmentName;
  if (typeof dept === "string") {
    out.departmentId = a.refs.departments.get(dept.toLowerCase()) ?? null;
  }
  return out;
}

function bankOf(v: PlannedRow["values"]) {
  const [routingCode, iban] = [v.bankRoutingCode, v.iban];
  if (typeof routingCode !== "string" || typeof iban !== "string") {
    return null;
  }
  return { routingCode, iban };
}

/** The stored values of the fields a patch changes (to restore). */
function beforeOf(row: EmployeeRow, patch: EmployeePatch, manager: boolean)
  : EmployeePatch {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(patch)) {
    out[k] = (row as unknown as Record<string, unknown>)[k] ?? null;
  }
  if (manager) out.managerId = row.managerId;
  return out as EmployeePatch;
}

async function bank(a: EmployeeApply, p: PlannedRow, id: string,
  before: EmployeeRow | null): Promise<void> {
  const b = bankOf(p.values);
  if (b === null) return;
  notSelf(a.ctx, id);
  await S.setBank(a.ctx, id, b);
  await writeImportRow(a.ctx, a.batchId, { row: p.row, type: "bank",
    entityId: id, action: before === null ? "create" : "update",
    before: before === null ? undefined : before.bank === null ? null
      : { routingCode: before.bank.routingCode, iban: before.bank.iban } });
}

async function create(a: EmployeeApply, p: PlannedRow): Promise<void> {
  const body = { ...patchOf(a, p.values), number: p.entityKey };
  if (body.departmentId === null) delete body.departmentId;
  const row = await S.createEmployee(a.ctx, body as EmployeeCreate);
  await a.ctx.tx.query(
    `UPDATE employees SET import_batch_id = $3
     WHERE company_id = $1 AND id = $2`,
    [a.ctx.tenant!.companyId, row.id, a.batchId]);
  a.created.set(p.entityKey, row.id);
  await writeImportRow(a.ctx, a.batchId, { row: p.row, type: "employee",
    entityId: row.id, action: "create" });
  await bank(a, p, row.id, null);
  const mgr = p.values.managerNumber;
  if (typeof mgr === "string") {
    a.managers.push({ row: p.row, id: row.id, number: mgr });
  }
}

async function update(a: EmployeeApply, p: PlannedRow): Promise<void> {
  const id = p.entityId!;
  const c = a.ctx.tenant!.companyId;
  const stored = await loadEmployee(a.ctx.tx, a.ctx.deps, c, id);
  const patch = patchOf(a, p.values);
  const mgr = p.values.managerNumber;
  if (Object.keys(patch).length > 0) {
    await S.updateEmployee(a.ctx, id, patch);
  }
  await writeImportRow(a.ctx, a.batchId, { row: p.row, type: "employee",
    entityId: id, action: "update",
    before: beforeOf(stored, patch, typeof mgr === "string") });
  await bank(a, p, id, stored);
  if (typeof mgr === "string") a.managers.push({ row: p.row, id, number: mgr });
}

/** Pass 1 for one employees row (creates and updates, no manager). */
export async function applyEmployee(a: EmployeeApply, p: PlannedRow)
  : Promise<void> {
  if (p.action === "create") return create(a, p);
  if (p.action === "update") return update(a, p);
  await writeImportRow(a.ctx, a.batchId, { row: p.row, type: "employee",
    entityId: p.entityId, action: "skip" });
}

/** Pass 2: managers, so one defined later in the file resolves. */
export async function applyManagers(a: EmployeeApply): Promise<void> {
  for (const m of a.managers) {
    const managerId = a.refs.employees.get(m.number)?.id ??
      a.created.get(m.number);
    await atRow(m.row, () => S.updateEmployee(a.ctx, m.id,
      { managerId: managerId ?? null }));
  }
}
