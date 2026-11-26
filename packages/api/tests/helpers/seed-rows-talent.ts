import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

const LEVELS = JSON.stringify([{ value: 1, label: "Low" },
  { value: 2, label: "High" }]);

async function seedSettings(admin: Db, c: string, user: string) {
  await admin.query(
    `INSERT INTO talent_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO rating_scales (id, company_id, name, levels, status,
       created_by, created_at) VALUES ($1, $2, 'Seed', $3, 'active', $4,
       $5)`, [rowId(c, "10"), c, LEVELS, user, AT]);
}

async function seedSkills(admin: Db, c: string, user: string,
  emp: string) {
  const skill = rowId(c, "11");
  await admin.query(
    `INSERT INTO skills (id, company_id, name, status, created_by,
       created_at) VALUES ($1, $2, 'Seed skill', 'active', $3, $4)`,
    [skill, c, user, AT]);
  await admin.query(
    `INSERT INTO employee_skills (company_id, employee_id, skill_id,
       self_level, updated_at) VALUES ($1, $2, $3, 1, $4)`,
    [c, emp, skill, AT]);
  await admin.query(
    `INSERT INTO succession_plans (id, company_id, title, required_skills,
       candidates, status, created_by, updated_at)
     VALUES ($1, $2, 'Seed plan', '[]', '[]', 'active', $3, $4)`,
    [rowId(c, "12"), c, user, AT]);
}

async function seedOkrs(admin: Db, c: string, user: string, emp: string) {
  const obj = rowId(c, "13");
  const kpi = rowId(c, "14");
  await admin.query(
    `INSERT INTO objectives (id, company_id, title, level, year, status,
       created_by, created_at) VALUES ($1, $2, 'Seed', 'company', 2026,
       'active', $3, $4)`, [obj, c, user, AT]);
  await admin.query(
    `INSERT INTO kpis (id, company_id, title, unit, direction,
       baseline_scaled, target_scaled, owner_employee_id, objective_id,
       year, status, created_by, created_at) VALUES ($1, $2, 'Seed', 'n',
       'increase', 0, 10000, $3, $4, 2026, 'active', $5, $6)`,
    [kpi, c, emp, obj, user, AT]);
  await admin.query(
    `INSERT INTO kpi_readings (id, company_id, kpi_id, value_scaled, as_of,
       author_user_id, at) VALUES ($1, $2, $3, 1, '2026-03-01', $4, $5)`,
    [rowId(c, "15"), c, kpi, user, AT]);
}

/** One row per Plan 10 tenant table (tenancy suite). */
export async function seedTalentRows(admin: Db, c: string, user: string,
  emp: string): Promise<void> {
  await seedSettings(admin, c, user);
  await seedSkills(admin, c, user, emp);
  await seedOkrs(admin, c, user, emp);
}
