import {
  SUCCESSION_NOTE,
  type Readiness,
  type SuccessionPlan,
  type SuccessionPlanCreate,
  type SuccessionPlanUpdate,
} from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { changedKeys, co, found, nowIso, today, type IdCtx } from "./ctx";
import { people, personRefs } from "./people";
import { sealer } from "./seal";
import { skillGaps } from "./skill-gaps";
import { levelRows } from "./skills";

type Candidate = { employeeId: string; readiness: Readiness;
  note?: string | undefined };
type Required = { skillId: string; level: number };

interface PlanRow {
  id: string; title: string; incumbent_employee_id: string | null;
  department_id: string | null; required_skills: Required[];
  candidates: Candidate[]; candidates_enc: string | null;
  status: "active" | "archived"; updated_at: string;
}

/** Candidates (readiness and notes) are sealed per plan row. */
const box = (ctx: ReqCtx) => sealer(ctx, "succession_plans",
  "candidates_enc");

async function opened(ctx: ReqCtx, rows: PlanRow[]): Promise<PlanRow[]> {
  const b = await box(ctx);
  return rows.map((r) => r.candidates_enc === null ? r
    : { ...r, candidates: b.open<Candidate[]>(r.id, r.candidates_enc) });
}

async function toPlan(ctx: ReqCtx, r: PlanRow): Promise<SuccessionPlan> {
  const ids = [...r.candidates.map((c) => c.employeeId),
    ...(r.incumbent_employee_id === null ? [] : [r.incumbent_employee_id])];
  const refs = await personRefs(ctx.tx, co(ctx), ids);
  const levels = await levelRows(ctx.tx, co(ctx));
  const candidates = r.candidates.map((c) => {
    const confirmed = new Map<string, number>();
    for (const l of levels) {
      if (l.employee_id === c.employeeId && l.confirmed_level !== null) {
        confirmed.set(l.skill_id, l.confirmed_level);
      }
    }
    return { ...refs.get(c.employeeId)!, readiness: c.readiness,
      note: c.note ?? null, gaps: skillGaps(r.required_skills, confirmed) };
  });
  return { id: r.id, title: r.title,
    incumbent: r.incumbent_employee_id === null ? null
      : refs.get(r.incumbent_employee_id) ?? null,
    departmentId: r.department_id, requiredSkills: r.required_skills,
    candidates, coverage: r.candidates.some((c) =>
      c.readiness === "ready-now") ? "covered" : "at-risk",
    status: r.status, updatedAt: isoTimestamp(r.updated_at),
    note: SUCCESSION_NOTE };
}

async function row(ctx: ReqCtx, id: string): Promise<PlanRow> {
  const [r] = await ctx.tx.query<PlanRow>(
    "SELECT * FROM succession_plans WHERE company_id = $1 AND id = $2",
    [co(ctx), id]);
  return (await opened(ctx, [found(r)]))[0]!;
}

/** Candidates and incumbent active; no repeats; skills exist. */
async function check(ctx: ReqCtx, incumbent: string | null,
  candidates: Candidate[], required: Required[]) {
  const active = new Set((await people(ctx.tx, co(ctx), today(ctx)))
    .filter((p) => p.active).map((p) => p.employeeId));
  const ids = candidates.map((c) => c.employeeId);
  const bad = ids.some((id) => !active.has(id) || id === incumbent) ||
    new Set(ids).size !== ids.length ||
    (incumbent !== null && !active.has(incumbent));
  if (bad) throw new ApiError("CANDIDATE_INVALID");
  const skills = await ctx.tx.query<{ id: string }>(
    "SELECT id FROM skills WHERE company_id = $1", [co(ctx)]);
  const known = new Set(skills.map((s) => s.id));
  if (required.some((r) => !known.has(r.skillId))) {
    throw new ApiError("NOT_FOUND", undefined,
      { fields: ["body.requiredSkills"] });
  }
}

export async function listPlans(ctx: ReqCtx) {
  const rows = await ctx.tx.query<PlanRow>(
    `SELECT * FROM succession_plans WHERE company_id = $1
     ORDER BY title, id`, [co(ctx)]);
  const items: SuccessionPlan[] = [];
  for (const r of await opened(ctx, rows)) {
    items.push(await toPlan(ctx, r));
  }
  return { items };
}

export async function getPlan(ctx: IdCtx) {
  return toPlan(ctx, await row(ctx, ctx.params.id));
}

export async function createPlan(ctx: ReqCtx<SuccessionPlanCreate>) {
  const b = ctx.body;
  await check(ctx, b.incumbentEmployeeId ?? null, b.candidates,
    b.requiredSkills);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO succession_plans (id, company_id, title,
       incumbent_employee_id, department_id, required_skills,
       candidates_enc, status, created_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', $8, $9)`,
    [id, co(ctx), b.title, b.incumbentEmployeeId ?? null,
      b.departmentId ?? null, JSON.stringify(b.requiredSkills),
      (await box(ctx)).seal(id, b.candidates), ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "succession.plan.created", "succession-plan", id);
  return toPlan(ctx, await row(ctx, id));
}

/** `candidates` replaces the list (no delete needed). */
export async function updatePlan(ctx: IdCtx<SuccessionPlanUpdate>) {
  const p = await row(ctx, ctx.params.id);
  const b = ctx.body;
  const pick = <T>(v: T | undefined, old: T) => v === undefined ? old : v;
  const incumbent = pick(b.incumbentEmployeeId, p.incumbent_employee_id);
  const candidates = pick(b.candidates, p.candidates);
  const required = pick(b.requiredSkills, p.required_skills);
  await check(ctx, incumbent, candidates, required);
  await ctx.tx.query(
    `UPDATE succession_plans SET title = $3, incumbent_employee_id = $4,
       department_id = $5, required_skills = $6, candidates = NULL,
       candidates_enc = $7, status = $8, updated_at = $9
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), p.id, pick(b.title, p.title), incumbent,
      pick(b.departmentId, p.department_id), JSON.stringify(required),
      (await box(ctx)).seal(p.id, candidates), pick(b.status, p.status),
      nowIso(ctx)]);
  await audit(ctx, "succession.plan.updated", "succession-plan", p.id,
    { changed: changedKeys(b) });
  return toPlan(ctx, await row(ctx, p.id));
}
