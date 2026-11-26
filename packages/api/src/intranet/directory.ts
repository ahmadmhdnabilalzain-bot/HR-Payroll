import {
  DIRECTORY_DEFAULTS,
  DirectoryPrefs,
  type Celebration,
  type DirectoryEntry,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { intranetAudit } from "./access";
import { celebrationsBetween } from "./celebrations";
import { intranetSettings } from "./settings";

/**
 * The directory's only columns: names, job, department, manager, email
 * and the person's own preferences; never pay, bank details or
 * identity numbers (directory.test.ts scans this file).
 */
export interface DirectoryRow {
  id: string;
  full_name: string;
  full_name_ar: string | null;
  job_title: string;
  email: string | null;
  joining_date: string;
  department_name: string | null;
  manager_name: string | null;
  prefs: unknown;
}

export const DIRECTORY_SELECT = `SELECT e.id, e.full_name, e.full_name_ar,
    e.job_title, e.email, e.joining_date, d.name AS department_name,
    m.full_name AS manager_name, p.body AS prefs
  FROM employees e
  LEFT JOIN departments d ON d.company_id = e.company_id
    AND d.id = e.department_id
  LEFT JOIN employees m ON m.company_id = e.company_id
    AND m.id = e.manager_id
  LEFT JOIN directory_prefs p ON p.company_id = e.company_id
    AND p.employee_id = e.id`;

export function prefsOf(raw: unknown): DirectoryPrefs {
  const p = DirectoryPrefs.safeParse(raw);
  return p.success ? p.data : DIRECTORY_DEFAULTS;
}

/** The only directory serializer (email and phone by the person's
 * own choice). */
export function toDirectoryEntry(r: DirectoryRow, prefs: DirectoryPrefs)
  : DirectoryEntry {
  return { employeeId: r.id, fullName: r.full_name,
    fullNameAr: r.full_name_ar, jobTitle: r.job_title,
    departmentName: r.department_name, managerName: r.manager_name,
    email: prefs.showEmail ? r.email : null,
    workPhone: prefs.showPhone ? prefs.workPhone : null };
}

/** Active employees (no last working day passed), optionally filtered. */
export async function directoryRows(tx: Db, companyId: string,
  today: string, q?: string, departmentId?: string)
  : Promise<DirectoryRow[]> {
  const rows = await tx.query<DirectoryRow>(`${DIRECTORY_SELECT}
    WHERE e.company_id = $1 AND (e.last_working_date IS NULL
      OR e.last_working_date >= $2)
      AND ($3::uuid IS NULL OR e.department_id = $3)
    ORDER BY e.full_name, e.id`, [companyId, today, departmentId ?? null]);
  if (q === undefined) return rows;
  const n = q.toLowerCase();
  return rows.filter((r) => [r.full_name, r.full_name_ar ?? "",
    r.job_title].some((x) => x.toLowerCase().includes(n)));
}

export async function listDirectory(ctx: ReqCtx<unknown,
  { q?: string; departmentId?: string }>) {
  const rows = await directoryRows(ctx.tx, ctx.tenant!.companyId,
    dubaiDate(ctx.deps.now()), ctx.query.q,
    ctx.query.departmentId);
  return { items: rows.map((r) => toDirectoryEntry(r, prefsOf(r.prefs))) };
}

function ownEmployee(ctx: ReqCtx): string {
  const id = ctx.tenant!.employeeId;
  if (id === null) throw new ApiError("NO_EMPLOYEE_LINK");
  return id;
}

export async function getMyPrefs(ctx: ReqCtx): Promise<DirectoryPrefs> {
  const [r] = await ctx.tx.query<{ body: unknown }>(
    `SELECT body FROM directory_prefs WHERE company_id = $1
       AND employee_id = $2`, [ctx.tenant!.companyId, ownEmployee(ctx)]);
  return prefsOf(r?.body);
}

export async function putMyPrefs(ctx: ReqCtx<DirectoryPrefs>)
  : Promise<DirectoryPrefs> {
  const before = await getMyPrefs(ctx);
  const id = ownEmployee(ctx);
  await ctx.tx.query(
    `INSERT INTO directory_prefs (company_id, employee_id, body)
     VALUES ($1, $2, $3) ON CONFLICT (company_id, employee_id)
     DO UPDATE SET body = EXCLUDED.body`,
    [ctx.tenant!.companyId, id, JSON.stringify(ctx.body)]);
  const changed = (Object.keys(ctx.body) as (keyof DirectoryPrefs)[])
    .filter((k) => JSON.stringify(ctx.body[k]) !==
      JSON.stringify(before[k])).sort();
  await intranetAudit(ctx, "directory.prefs-updated", "employee", id,
    { changed });
  return ctx.body;
}

export async function listCelebrations(ctx: ReqCtx<unknown,
  { from: string; to: string }>): Promise<{ items: Celebration[] }> {
  const c = ctx.tenant!.companyId;
  const rows = await directoryRows(ctx.tx, c, ctx.query.from);
  const s = await intranetSettings(ctx.tx, c);
  const people = rows.map((r) => {
    const p = prefsOf(r.prefs);
    return { employeeId: r.id, fullName: r.full_name,
      joiningDate: r.joining_date, birthday: p.birthday,
      showBirthday: p.showBirthday };
  });
  return { items: celebrationsBetween(people, ctx.query, s) };
}
