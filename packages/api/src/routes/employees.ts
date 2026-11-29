import type {
  BankDetails,
  EmployeeCreate,
  EmployeeUpdate,
  SalaryUpdate,
} from "@payroll/contract";
import { appendAudit, type AuditData } from "../audit/audit";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import {
  checkEmployeeRefs,
  checkKeyMayWrite,
  checkSalary,
  insertEmployee,
  bankIsUnchanged,
  saveBank,
  saveSalary,
  updateEmployee,
} from "../people/employee-writes";
import { listEmployees, loadEmployee } from "../people/employees";
import { toEmployeeView } from "../people/redact";
import { dubaiDate } from "../time/dubai";

type IdCtx<B = unknown> = ReqCtx<B, unknown, { id: string }>;

const company = (ctx: ReqCtx) => ctx.tenant!.companyId;
const today = (ctx: ReqCtx) => dubaiDate(ctx.deps.now());

async function audit(ctx: ReqCtx, action: string, id: string,
  data: AuditData = {}): Promise<void> {
  await appendAudit(ctx.tx, { companyId: company(ctx),
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "employee", entityId: id, data });
}

/** One employee the caller may see (out of scope: 404), decrypted
 * for the caller only. */
const visible = (ctx: IdCtx) => loadEmployee(ctx.tx, ctx.deps,
  company(ctx), ctx.params.id, ctx.tenant!);

async function view(ctx: ReqCtx, id: string) {
  const row = await loadEmployee(ctx.tx, ctx.deps, company(ctx), id,
    ctx.tenant!);
  return toEmployeeView(row, ctx.tenant!, today(ctx));
}

async function list(ctx: ReqCtx) {
  const rows = await listEmployees(ctx.tx, ctx.deps, company(ctx),
    ctx.tenant!);
  return { items: rows.map((r) =>
    toEmployeeView(r, ctx.tenant!, today(ctx))) };
}

async function create(ctx: ReqCtx<EmployeeCreate>) {
  const id = ctx.deps.newId();
  await checkEmployeeRefs(ctx.tx, company(ctx), ctx.body, null);
  await insertEmployee(ctx.tx, ctx.deps, company(ctx), id, ctx.body);
  await audit(ctx, "employee.created", id);
  await emitEvent(eventCtx(ctx), { type: "employee.created",
    employeeId: id });
  return view(ctx, id);
}

async function update(ctx: IdCtx<EmployeeUpdate>) {
  checkKeyMayWrite(ctx.body, ctx.tenant!.apiScopes);
  const row = await visible(ctx);
  const changed = Object.keys(ctx.body).filter((k) =>
    ctx.body[k as keyof EmployeeUpdate] !== undefined).sort();
  await checkEmployeeRefs(ctx.tx, company(ctx), ctx.body, row.id);
  await updateEmployee(ctx.tx, ctx.deps, company(ctx), row.id, ctx.body);
  await audit(ctx, "employee.updated", row.id, { changed });
  await emitEvent(eventCtx(ctx), { type: "employee.updated",
    employeeId: row.id });
  return view(ctx, row.id);
}

/** Only an owner may change their own salary or bank details. */
function notSelf(ctx: IdCtx): void {
  const t = ctx.tenant!;
  if (t.employeeId === ctx.params.id && t.role !== "owner") {
    throw new ApiError("SOD_VIOLATION");
  }
}

async function putSalary(ctx: IdCtx<SalaryUpdate>) {
  notSelf(ctx);
  const row = await visible(ctx);
  checkSalary(ctx.body.components);
  const version = await saveSalary(ctx.tx, ctx.deps, company(ctx), row.id,
    ctx.body.components);
  await audit(ctx, "employee.salary.updated", row.id, { version });
  return view(ctx, row.id);
}

async function putBank(ctx: IdCtx<BankDetails>) {
  notSelf(ctx);
  const row = await visible(ctx);
  if (await bankIsUnchanged(ctx.tx, ctx.deps, company(ctx), row.id,
    ctx.body)) return view(ctx, row.id);
  await saveBank(ctx.tx, ctx.deps, company(ctx), row.id, ctx.body);
  await audit(ctx, "employee.bank.updated", row.id,
    { changed: ["routingCode", "iban"] });
  return view(ctx, row.id);
}

/** Full IBAN (owner/hr, MFA session); every reveal is audited. */
async function revealBank(ctx: IdCtx) {
  const row = await visible(ctx);
  if (row.unreadable.includes("bank")) {
    throw new ApiError("EMPLOYEE_DATA_UNREADABLE");
  }
  if (row.bank === null) throw new ApiError("NOT_FOUND");
  await audit(ctx, "employee.bank.revealed", row.id);
  return { routingCode: row.bank.routingCode, iban: row.bank.iban };
}

export function registerEmployeeRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listEmployees", list);
  register(app, deps, "getEmployee", async (ctx: IdCtx) =>
    toEmployeeView(await visible(ctx), ctx.tenant!, today(ctx)));
  register(app, deps, "createEmployee", create);
  register(app, deps, "updateEmployee", update);
  register(app, deps, "putEmployeeSalary", putSalary);
  register(app, deps, "putEmployeeBank", putBank);
  register(app, deps, "getEmployeeBank", revealBank);
}
