import type {
  EmployeeSkill,
  EmployeeSkillPut,
  Skill,
  SkillCreate,
  SkillsMatrix,
  SkillUpdate,
} from "@payroll/contract";
import { isoTimestamp, type Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { employeeInScope } from "../people/employee-scope";
import { inScope, viewerScope } from "../people/redact";
import { audit } from "./audit";
import { changedKeys, co, found, isPayroll, nowIso, today } from "./ctx";
import type { IdCtx } from "./ctx";
import { people } from "./people";
import { loadScale } from "./scales";
import { getTalentSettings } from "./settings";

interface SkillRow { id: string; name: string; name_ar: string | null;
  category: string | null; status: "active" | "retired" }

const toSkill = (r: SkillRow): Skill => ({ id: r.id, name: r.name,
  nameAr: r.name_ar, category: r.category, status: r.status });

const SELECT = `SELECT id, name, name_ar, category, status FROM skills
  WHERE company_id = $1`;

export async function loadSkill(tx: Db, c: string, id: string) {
  const [r] = await tx.query<SkillRow>(`${SELECT} AND id = $2`, [c, id]);
  return toSkill(found(r));
}

export async function listSkills(ctx: ReqCtx) {
  const rows = await ctx.tx.query<SkillRow>(`${SELECT} ORDER BY name, id`,
    [co(ctx)]);
  return { items: rows.map(toSkill) };
}

async function nameFree(ctx: ReqCtx, name: string, self: string | null) {
  const dup = await ctx.tx.query(
    `SELECT 1 FROM skills WHERE company_id = $1 AND lower(name) = lower($2)
     AND id IS DISTINCT FROM $3`, [co(ctx), name, self]);
  if (dup.length > 0) throw new ApiError("SKILL_NAME_TAKEN");
}

export async function createSkill(ctx: ReqCtx<SkillCreate>) {
  await nameFree(ctx, ctx.body.name, null);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO skills (id, company_id, name, name_ar, category, status,
       created_by, created_at) VALUES ($1, $2, $3, $4, $5, 'active', $6,
       $7)`, [id, co(ctx), ctx.body.name, ctx.body.nameAr ?? null,
      ctx.body.category ?? null, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "skill.created", "skill", id);
  return loadSkill(ctx.tx, co(ctx), id);
}

export async function updateSkill(ctx: IdCtx<SkillUpdate>) {
  const s = await loadSkill(ctx.tx, co(ctx), ctx.params.id);
  const b = ctx.body;
  if (b.name !== undefined) await nameFree(ctx, b.name, s.id);
  await ctx.tx.query(
    `UPDATE skills SET name = $3, name_ar = $4, category = $5, status = $6
     WHERE company_id = $1 AND id = $2`, [co(ctx), s.id, b.name ?? s.name,
      b.nameAr === undefined ? s.nameAr : b.nameAr,
      b.category === undefined ? s.category : b.category,
      b.status ?? s.status]);
  await audit(ctx, "skill.updated", "skill", s.id,
    { changed: changedKeys(b) });
  return loadSkill(ctx.tx, co(ctx), s.id);
}

/** The company's skill scale, else 422 SKILL_SCALE_NOT_SET. */
export async function skillScale(tx: Db, c: string) {
  const id = (await getTalentSettings(tx, c)).skillScaleId;
  if (id === null) throw new ApiError("SKILL_SCALE_NOT_SET");
  return loadScale(tx, c, id);
}

type PutCtx = ReqCtx<EmployeeSkillPut, unknown,
  { id: string; skillId: string }>;

/** The subject sets selfLevel only; manager, owner, hr confirmedLevel. */
function checkWriter(ctx: PutCtx, managerId: string | null) {
  const own = ctx.tenant!.employeeId;
  const subject = own !== null && own === ctx.params.id;
  const confirmer = isPayroll(ctx) || (own !== null && managerId === own);
  const b = ctx.body;
  if (b.selfLevel !== undefined && !subject) throw new ApiError("FORBIDDEN");
  if (b.confirmedLevel !== undefined && !confirmer) {
    throw new ApiError("FORBIDDEN");
  }
}

export async function putEmployeeSkill(ctx: PutCtx): Promise<EmployeeSkill> {
  const ref = await employeeInScope(ctx.tx, co(ctx), ctx.tenant!,
    ctx.params.id);
  checkWriter(ctx, ref.managerId);
  const skill = await loadSkill(ctx.tx, co(ctx), ctx.params.skillId);
  if (skill.status !== "active") throw new ApiError("SKILL_RETIRED");
  const values = (await skillScale(ctx.tx, co(ctx))).levels
    .map((l) => l.value);
  const b = ctx.body;
  for (const v of [b.selfLevel, b.confirmedLevel]) {
    if (typeof v === "number" && !values.includes(v)) {
      throw new ApiError("RATING_NOT_IN_SCALE");
    }
  }
  await upsertLevel(ctx);
  const fields = [b.selfLevel !== undefined ? "self" : null,
    b.confirmedLevel !== undefined ? "confirmed" : null,
    b.note !== undefined ? "note" : null].filter((x) => x !== null);
  await audit(ctx, "employee.skill.updated", "employee", ctx.params.id,
    { skillId: skill.id, fields });
  return loadEmployeeSkill(ctx.tx, co(ctx), ctx.params.id, skill.id);
}

async function upsertLevel(ctx: PutCtx) {
  const b = ctx.body;
  const set = (k: unknown) => k !== undefined;
  await ctx.tx.query(
    `INSERT INTO employee_skills (company_id, employee_id, skill_id,
       self_level, confirmed_level, confirmed_by, note, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (employee_id, skill_id) DO UPDATE SET
       self_level = CASE WHEN $9 THEN $4 ELSE employee_skills.self_level
         END,
       confirmed_level = CASE WHEN $10 THEN $5
         ELSE employee_skills.confirmed_level END,
       confirmed_by = CASE WHEN $10 THEN $6
         ELSE employee_skills.confirmed_by END,
       note = CASE WHEN $11 THEN $7 ELSE employee_skills.note END,
       updated_at = $8`,
    [co(ctx), ctx.params.id, ctx.params.skillId, b.selfLevel ?? null,
      b.confirmedLevel ?? null,
      set(b.confirmedLevel) ? ctx.user!.id : null, b.note ?? null,
      nowIso(ctx), set(b.selfLevel), set(b.confirmedLevel), set(b.note)]);
}

interface LevelRow { employee_id: string; skill_id: string;
  self_level: number | null; confirmed_level: number | null;
  confirmed_by: string | null; updated_at: string }

async function loadEmployeeSkill(tx: Db, c: string, e: string,
  s: string): Promise<EmployeeSkill> {
  const [r] = await tx.query<LevelRow>(
    `SELECT * FROM employee_skills WHERE company_id = $1
     AND employee_id = $2 AND skill_id = $3`, [c, e, s]);
  const x = found(r);
  return { employeeId: x.employee_id, skillId: x.skill_id,
    selfLevel: x.self_level, confirmedLevel: x.confirmed_level,
    confirmedBy: x.confirmed_by, updatedAt: isoTimestamp(x.updated_at) };
}

/** Every level of the company, by employee then skill. */
export async function levelRows(tx: Db, c: string) {
  return tx.query<LevelRow>(
    "SELECT * FROM employee_skills WHERE company_id = $1", [c]);
}

type MatrixCtx = ReqCtx<unknown, { departmentId?: string;
  skillId?: string }>;

/** Viewer scope, active employees only. */
export async function skillsMatrix(ctx: MatrixCtx): Promise<SkillsMatrix> {
  const q = ctx.query;
  const scope = viewerScope(ctx.tenant!);
  const id = (await getTalentSettings(ctx.tx, co(ctx))).skillScaleId;
  const scale = id === null ? [] : (await loadScale(ctx.tx, co(ctx), id))
    .levels;
  const skills = (await listSkills(ctx)).items.filter((s) =>
    s.status === "active" && (q.skillId === undefined || s.id === q.skillId));
  const levels = await levelRows(ctx.tx, co(ctx));
  const rows = (await people(ctx.tx, co(ctx), today(ctx))).filter((p) =>
    p.active && inScope(scope, { id: p.employeeId, managerId: p.managerId })
    && (q.departmentId === undefined || p.departmentId === q.departmentId));
  return { scale, skills, rows: rows.map((p) => ({
    employeeId: p.employeeId, name: p.fullName,
    departmentId: p.departmentId, jobTitle: p.jobTitle,
    levels: skills.map((s) => {
      const l = levels.find((x) => x.employee_id === p.employeeId &&
        x.skill_id === s.id);
      return { skillId: s.id, selfLevel: l?.self_level ?? null,
        confirmedLevel: l?.confirmed_level ?? null };
    }) })) };
}
