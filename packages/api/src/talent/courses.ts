import type {
  Course,
  CourseCreate,
  CourseUpdate,
  TrainingAudience,
  TrainingRequirement,
  TrainingRequirementCreate,
  TrainingRequirementUpdate,
} from "@payroll/contract";
import { isoTimestamp, type Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { audit } from "./audit";
import { changedKeys, co, found, nowIso, today, type IdCtx } from "./ctx";

interface CourseRow { id: string; title: string; title_ar: string | null;
  provider: string | null; delivery_mode: Course["deliveryMode"];
  duration_hours: number | null; certificate_validity_months: number | null;
  status: "active" | "retired"; created_at: string }

const toCourse = (r: CourseRow): Course => ({ id: r.id, title: r.title,
  titleAr: r.title_ar, provider: r.provider, deliveryMode: r.delivery_mode,
  durationHours: r.duration_hours,
  certificateValidityMonths: r.certificate_validity_months,
  status: r.status, createdAt: isoTimestamp(r.created_at) });

export async function courses(tx: Db, c: string): Promise<Course[]> {
  const rows = await tx.query<CourseRow>(
    "SELECT * FROM courses WHERE company_id = $1 ORDER BY title, id", [c]);
  return rows.map(toCourse);
}

export async function loadCourse(tx: Db, c: string, id: string) {
  const [r] = await tx.query<CourseRow>(
    "SELECT * FROM courses WHERE company_id = $1 AND id = $2", [c, id]);
  return toCourse(found(r));
}

export async function listCourses(ctx: ReqCtx) {
  return { items: await courses(ctx.tx, co(ctx)) };
}

export async function createCourse(ctx: ReqCtx<CourseCreate>) {
  const b = ctx.body;
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO courses (id, company_id, title, title_ar, provider,
       delivery_mode, duration_hours, certificate_validity_months, status,
       created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active', $9, $10)`,
    [id, co(ctx), b.title, b.titleAr ?? null, b.provider ?? null,
      b.deliveryMode, b.durationHours ?? null,
      b.certificateValidityMonths ?? null, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "course.created", "course", id);
  return loadCourse(ctx.tx, co(ctx), id);
}

const pick = <T>(v: T | undefined, old: T) => v === undefined ? old : v;

export async function updateCourse(ctx: IdCtx<CourseUpdate>) {
  const c = await loadCourse(ctx.tx, co(ctx), ctx.params.id);
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE courses SET title = $3, title_ar = $4, provider = $5,
       delivery_mode = $6, duration_hours = $7,
       certificate_validity_months = $8, status = $9
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), c.id, pick(b.title, c.title), pick(b.titleAr, c.titleAr),
      pick(b.provider, c.provider), pick(b.deliveryMode, c.deliveryMode),
      pick(b.durationHours, c.durationHours),
      pick(b.certificateValidityMonths, c.certificateValidityMonths),
      pick(b.status, c.status)]);
  await audit(ctx, "course.updated", "course", c.id,
    { changed: changedKeys(b) });
  return loadCourse(ctx.tx, co(ctx), c.id);
}

interface ReqRow { id: string; course_id: string;
  audience: TrainingAudience; due_within_days: number;
  renew_every_months: number | null; status: "active" | "retired";
  created_on: unknown }

const dateOf = (v: unknown) => v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

const toReq = (r: ReqRow): TrainingRequirement => ({ id: r.id,
  courseId: r.course_id, audience: r.audience,
  dueWithinDays: r.due_within_days, renewEveryMonths: r.renew_every_months,
  status: r.status, createdOn: dateOf(r.created_on),
  label: "company rule, not law" });

export async function requirements(tx: Db, c: string)
  : Promise<TrainingRequirement[]> {
  const rows = await tx.query<ReqRow>(`SELECT * FROM training_requirements
    WHERE company_id = $1 ORDER BY created_on, id`, [c]);
  return rows.map(toReq);
}

async function loadReq(tx: Db, c: string, id: string) {
  const [r] = await tx.query<ReqRow>(`SELECT * FROM training_requirements
    WHERE company_id = $1 AND id = $2`, [c, id]);
  return toReq(found(r));
}

export async function listRequirements(ctx: ReqCtx) {
  return { items: await requirements(ctx.tx, co(ctx)) };
}

export async function createRequirement(
  ctx: ReqCtx<TrainingRequirementCreate>) {
  const b = ctx.body;
  await loadCourse(ctx.tx, co(ctx), b.courseId);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO training_requirements (id, company_id, course_id,
       audience, due_within_days, renew_every_months, status, created_on,
       created_by) VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8)`,
    [id, co(ctx), b.courseId, JSON.stringify(b.audience), b.dueWithinDays,
      b.renewEveryMonths ?? null, today(ctx), ctx.user!.id]);
  await audit(ctx, "training.requirement.created", "training-requirement",
    id, { courseId: b.courseId });
  return loadReq(ctx.tx, co(ctx), id);
}

export async function updateRequirement(
  ctx: IdCtx<TrainingRequirementUpdate>) {
  const r = await loadReq(ctx.tx, co(ctx), ctx.params.id);
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE training_requirements SET audience = $3, due_within_days = $4,
       renew_every_months = $5, status = $6 WHERE company_id = $1
     AND id = $2`, [co(ctx), r.id, JSON.stringify(pick(b.audience,
      r.audience)), pick(b.dueWithinDays, r.dueWithinDays),
    pick(b.renewEveryMonths, r.renewEveryMonths), pick(b.status, r.status)]);
  await audit(ctx, "training.requirement.updated", "training-requirement",
    r.id, { changed: changedKeys(b) });
  return loadReq(ctx.tx, co(ctx), r.id);
}
