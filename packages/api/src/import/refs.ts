import type { ColumnMapping, ImportKind } from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { balanceFor } from "../leave/balances";
import { listEmployees, type EmployeeRow } from "../people/employees";
import { dubaiDate } from "../time/dubai";
import type { Grid } from "./grid";

/** The stored values an employees row is compared with (NO_CHANGE). */
export type StoredView = Record<string, string | null>;

export interface RefEmployee {
  id: string;
  /** Changes with any write to the row (md5 of the row text). */
  version: string;
  view: StoredView;
}

/** Reference data one validation reads (internal, never serialised). */
export interface ImportRefs {
  today: string;
  employees: Map<string, RefEmployee>;
  departments: Map<string, string>;
  leaveTypes: Map<string, { id: string; kept: boolean }>;
  attendance: Set<string>;
  balances: Map<string, number>;
}

/** The comparable fields of a stored employee, as import text. */
export function storedView(e: EmployeeRow, deptName: string | null,
  managerNumber: string | null): StoredView {
  return { fullName: e.fullName, fullNameAr: e.fullNameAr, email: e.email,
    jobTitle: e.jobTitle, nationality: e.nationality,
    workerClass: e.workerClass, joiningDate: e.joiningDate,
    departmentName: deptName?.toLowerCase() ?? null, managerNumber,
    labourPersonId: e.labourPersonId, emiratesIdNumber: e.emiratesIdNumber,
    bankRoutingCode: e.bank?.routingCode ?? null, iban: e.bank?.iban ?? null };
}

export async function employeeVersions(tx: Db, companyId: string)
  : Promise<Map<string, string>> {
  const rows = await tx.query<{ id: string; version: string }>(
    `SELECT id, md5(e::text) AS version FROM employees e
     WHERE company_id = $1`, [companyId]);
  return new Map(rows.map((r) => [r.id, r.version]));
}

async function employees(ctx: ReqCtx, depts: Map<string, string>)
  : Promise<Map<string, RefEmployee>> {
  const c = ctx.tenant!.companyId;
  const rows = await listEmployees(ctx.tx, ctx.deps, c, ctx.tenant!);
  const versions = await employeeVersions(ctx.tx, c);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const deptById = new Map([...depts].map(([n, id]) => [id, n]));
  return new Map(rows.map((r) => [r.number, { id: r.id,
    version: versions.get(r.id) ?? "",
    view: storedView(r, r.departmentId === null ? null
      : deptById.get(r.departmentId) ?? null,
    r.managerId === null ? null : byId.get(r.managerId)?.number ?? null) }]));
}

async function departments(tx: Db, companyId: string) {
  const rows = await tx.query<{ id: string; name: string }>(
    "SELECT id, name FROM departments WHERE company_id = $1 ORDER BY id",
    [companyId]);
  return new Map(rows.map((r) => [r.name.toLowerCase(), r.id]));
}

async function leaveTypes(tx: Db, companyId: string) {
  const rows = await tx.query<{ id: string; name: string;
    annual_days: number | null }>(
    `SELECT id, name, annual_days FROM leave_types WHERE company_id = $1
     ORDER BY id`, [companyId]);
  return new Map(rows.map((r) => [r.name.toLowerCase(),
    { id: r.id, kept: r.annual_days !== null }]));
}

async function attendance(tx: Db, companyId: string): Promise<Set<string>> {
  const rows = await tx.query<{ employee_id: string; date: string }>(
    "SELECT employee_id, date FROM attendance WHERE company_id = $1",
    [companyId]);
  return new Set(rows.map((r) => `${r.employee_id}|${r.date}`));
}

/** `pairs`: "<employeeId>|<typeId>|<year>" the file names. */
async function balances(tx: Db, companyId: string, pairs: Set<string>) {
  const out = new Map<string, number>();
  for (const key of pairs) {
    const [emp, type, year] = key.split("|");
    const b = await balanceFor(tx, companyId, emp!, type!, Number(year));
    out.set(key, b.remainingDays);
  }
  return out;
}

/** The balance keys a leave-balances grid names (known ones only). */
export function balancePairs(grid: Grid, m: ColumnMapping,
  r: Pick<ImportRefs, "employees" | "leaveTypes">): Set<string> {
  const out = new Set<string>();
  const cell = (cells: string[], k: string) =>
    m[k] === undefined ? "" : cells[m[k]!] ?? "";
  for (const row of grid.rows) {
    const emp = r.employees.get(cell(row.cells, "employeeNumber"));
    const type = r.leaveTypes.get(cell(row.cells, "leaveTypeName")
      .toLowerCase());
    const year = Number(cell(row.cells, "year"));
    if (emp === undefined || type === undefined || !type.kept) continue;
    if (!Number.isInteger(year) || year < 2000 || year > 2100) continue;
    out.add(`${emp.id}|${type.id}|${year}`);
  }
  return out;
}

/**
 * Loads what `validateRows` compares against: employees (with their
 * stored values and versions), departments, leave types, attendance
 * days and the balances the file names.
 */
export async function loadRefs(ctx: ReqCtx, kind: ImportKind, grid: Grid,
  mapping: ColumnMapping): Promise<ImportRefs> {
  const c = ctx.tenant!.companyId;
  const depts = await departments(ctx.tx, c);
  const refs: ImportRefs = { today: dubaiDate(ctx.deps.now()),
    departments: depts, employees: await employees(ctx, depts),
    leaveTypes: await leaveTypes(ctx.tx, c),
    attendance: kind === "attendance" ? await attendance(ctx.tx, c)
      : new Set(), balances: new Map() };
  if (kind === "leave-balances") {
    refs.balances = await balances(ctx.tx, c,
      balancePairs(grid, mapping, refs));
  }
  return refs;
}
