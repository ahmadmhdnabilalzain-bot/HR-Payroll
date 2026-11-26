import type { PersonRef } from "@payroll/contract";
import type { Db } from "../db/db";
import type { OrgRow } from "./org-chart";

/**
 * Colleague data every member may see (Ruling 24): names, job title,
 * department and manager of employees. Never salary, bank or ids.
 */
export interface PersonRow extends OrgRow {
  joiningDate: string;
  lastWorkingDate: string | null;
}

interface Raw {
  id: string;
  full_name: string;
  full_name_ar: string | null;
  job_title: string;
  department_id: string | null;
  department_name: string | null;
  manager_id: string | null;
  joining_date: string;
  last_working_date: string | null;
}

const dateOf = (v: unknown): string => v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

/** Active: no last working day, or it is today or later (Dubai). */
export const activeOn = (lastWorkingDate: string | null, today: string) =>
  lastWorkingDate === null || lastWorkingDate >= today;

/** Every employee of the company with the org chart projection. */
export async function people(tx: Db, companyId: string, today: string)
  : Promise<PersonRow[]> {
  const rows = await tx.query<Raw>(
    `SELECT e.id, e.full_name, e.full_name_ar, e.job_title,
       e.department_id, d.name AS department_name, e.manager_id,
       e.joining_date, e.last_working_date
     FROM employees e LEFT JOIN departments d
       ON d.company_id = e.company_id AND d.id = e.department_id
     WHERE e.company_id = $1 ORDER BY e.full_name, e.id`, [companyId]);
  return rows.map((r) => {
    const last = r.last_working_date === null ? null
      : dateOf(r.last_working_date);
    return { employeeId: r.id, fullName: r.full_name,
      fullNameAr: r.full_name_ar, jobTitle: r.job_title,
      departmentId: r.department_id, departmentName: r.department_name,
      managerId: r.manager_id, joiningDate: dateOf(r.joining_date),
      lastWorkingDate: last, active: activeOn(last, today) };
  });
}

/** `PersonRef`s by employee id (any status: history keeps names). */
export async function personRefs(tx: Db, companyId: string,
  ids: string[]): Promise<Map<string, PersonRef>> {
  if (ids.length === 0) return new Map();
  const rows = await tx.query<{ id: string; full_name: string }>(
    `SELECT id, full_name FROM employees WHERE company_id = $1
     AND id = ANY($2::uuid[])`, [companyId, [...new Set(ids)]]);
  return new Map(rows.map((r) => [r.id,
    { employeeId: r.id, name: r.full_name }]));
}

/** One `PersonRef` or null. */
export async function personRef(tx: Db, companyId: string,
  id: string | null): Promise<PersonRef | null> {
  if (id === null) return null;
  return (await personRefs(tx, companyId, [id])).get(id) ?? null;
}
