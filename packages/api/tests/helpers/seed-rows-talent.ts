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

async function seedAppraisals(admin: Db, c: string, user: string,
  emp: string) {
  const cyc = rowId(c, "16");
  const a = rowId(c, "17");
  await admin.query(
    `INSERT INTO appraisal_cycles (id, company_id, name, period_start,
       period_end, status, rating_scale_id, self_review, peer_review,
       questions, participants, due_dates, created_by, created_at)
     VALUES ($1, $2, 'Seed', '2026-01-01', '2026-06-30', 'draft', $3,
       true, '{"enabled":false,"maxPeers":1}', '[]', '{"allActive":true}',
       '{}', $4, $5)`, [cyc, c, rowId(c, "10"), user, AT]);
  await admin.query(
    `INSERT INTO appraisals (id, company_id, cycle_id, employee_id)
     VALUES ($1, $2, $3, $4)`, [a, c, cyc, emp]);
  await admin.query(
    `INSERT INTO appraisal_peers (company_id, appraisal_id,
       peer_employee_id, status) VALUES ($1, $2, $3, 'removed')`,
    [c, a, emp]);
  await admin.query(
    `INSERT INTO appraisal_reviews (id, company_id, appraisal_id, kind,
       author_user_id, status, answers_enc) VALUES ($1, $2, $3, 'self', $4,
       'draft', 'x')`, [rowId(c, "18"), c, a, user]);
}

async function seedBonus(admin: Db, c: string, user: string,
  emp: string) {
  const cyc = rowId(c, "16");
  await admin.query(
    `INSERT INTO bonus_plans (company_id, cycle_id, body, updated_by,
       updated_at) VALUES ($1, $2, '{}', $3, $4)`, [c, cyc, user, AT]);
  await admin.query(
    `INSERT INTO bonus_proposals (id, company_id, cycle_id, appraisal_id,
       employee_id, rating, body_enc, kind, status, pay_code, pay_year,
       pay_month, proposed_by, created_at) VALUES ($1, $2, $3, $4, $5, 1,
       'x', 'plan', 'proposed', $6, 2026, 4, $7, $8)`,
    [rowId(c, "19"), c, cyc, rowId(c, "17"), emp,
      `bonus-${c.slice(-12)}`, user, AT]);
}

async function seedTraining(admin: Db, c: string, user: string,
  emp: string) {
  const course = rowId(c, "1a");
  await admin.query(
    `INSERT INTO courses (id, company_id, title, delivery_mode, status,
       created_by, created_at) VALUES ($1, $2, 'Seed', 'online', 'active',
       $3, $4)`, [course, c, user, AT]);
  await admin.query(
    `INSERT INTO training_requirements (id, company_id, course_id,
       audience, due_within_days, status, created_on, created_by)
     VALUES ($1, $2, $3, '{}', 30, 'active', '2026-03-01', $4)`,
    [rowId(c, "1b"), c, course, user]);
  await admin.query(
    `INSERT INTO training_assignments (id, company_id, course_id,
       employee_id, status, assigned_by, assigned_at)
     VALUES ($1, $2, $3, $4, 'assigned', $5, $6)`,
    [rowId(c, "1c"), c, course, emp, user, AT]);
  await admin.query(
    `INSERT INTO certifications (id, company_id, employee_id, name,
       issued_on, expiry_derived, status, created_by, created_at)
     VALUES ($1, $2, $3, 'Seed', '2026-01-01', false, 'active', $4, $5)`,
    [rowId(c, "1d"), c, emp, user, AT]);
}

async function seedKudos(admin: Db, c: string, user: string,
  emp: string) {
  const k = rowId(c, "1e");
  await admin.query(
    `INSERT INTO kudos (id, company_id, author_user_id, message, status,
       created_at) VALUES ($1, $2, $3, 'Seed', 'visible', $4)`,
    [k, c, user, AT]);
  await admin.query(
    `INSERT INTO kudos_recipients (company_id, kudos_id, employee_id)
     VALUES ($1, $2, $3)`, [c, k, emp]);
}

async function seedSurveys(admin: Db, c: string, user: string,
  emp: string) {
  const v = rowId(c, "1f");
  await admin.query(
    `INSERT INTO surveys (id, company_id, title, questions, audience,
       status, created_by, created_at) VALUES ($1, $2, 'Seed', '[]', '{}',
       'open', $3, $4)`, [v, c, user, AT]);
  for (const t of ["survey_invitees", "survey_participation"]) {
    await admin.query(`INSERT INTO ${t} (company_id, survey_id,
      employee_id) VALUES ($1, $2, $3)`, [c, v, emp]);
  }
  await admin.query(
    `INSERT INTO survey_responses (id, company_id, survey_id, group_key,
       answers) VALUES ($1, $2, $3, 'none', '{}')`, [rowId(c, "20"), c, v]);
}

/** One row per Plan 10 tenant table (tenancy suite). */
export async function seedTalentRows(admin: Db, c: string, user: string,
  emp: string): Promise<void> {
  await seedSettings(admin, c, user);
  await seedSkills(admin, c, user, emp);
  await seedOkrs(admin, c, user, emp);
  await seedAppraisals(admin, c, user, emp);
  await seedBonus(admin, c, user, emp);
  await seedTraining(admin, c, user, emp);
  await seedKudos(admin, c, user, emp);
  await seedSurveys(admin, c, user, emp);
}
