import {
  ANONYMITY_NOTE,
  type Audience,
  type Role,
  type Survey,
  type SurveyCreate,
  type SurveyQuestion,
  type SurveyUpdate,
} from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { inAudience } from "../library/audience";
import { audit } from "./audit";
import { changedKeys, co, found, isPayroll, nowIso, today } from "./ctx";
import type { IdCtx } from "./ctx";
import { people } from "./people";
import { getTalentSettings } from "./settings";

export interface SurveyRow {
  id: string; title: string; questions: SurveyQuestion[];
  audience: Audience; status: "draft" | "open" | "closed";
  closes_on: unknown; min_group_size: number | null;
  invited_count: number | null; opened_at: string | null;
  closed_at: string | null; response_count: number;
}

const SELECT = `SELECT s.*, (SELECT count(*)::int FROM survey_responses r
  WHERE r.company_id = s.company_id AND r.survey_id = s.id)
  AS response_count FROM surveys s WHERE s.company_id = $1`;

export const dateOf = (v: unknown) => v === null ? null : v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
const ts = (v: string | null) => v === null ? null : isoTimestamp(v);

export async function surveyRow(ctx: ReqCtx, id: string, lock = false)
  : Promise<SurveyRow> {
  const [r] = await ctx.tx.query<SurveyRow>(`${SELECT} AND s.id = $2
    ${lock ? "FOR UPDATE OF s" : ""}`, [co(ctx), id]);
  return found(r);
}

/** The caller's invitation and participation (never their answers). */
async function mine(ctx: ReqCtx, id: string) {
  const me = ctx.tenant!.employeeId;
  if (me === null) return { invited: false, responded: false };
  const [r] = await ctx.tx.query<{ invited: boolean; responded: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM survey_invitees WHERE company_id = $1
       AND survey_id = $2 AND employee_id = $3) AS invited,
     EXISTS (SELECT 1 FROM survey_participation WHERE company_id = $1
       AND survey_id = $2 AND employee_id = $3) AS responded`,
    [co(ctx), id, me]);
  return r!;
}

async function toSurvey(ctx: ReqCtx, r: SurveyRow): Promise<Survey> {
  const p = isPayroll(ctx);
  const m = await mine(ctx, r.id);
  return { id: r.id, title: r.title, questions: r.questions,
    audience: p ? r.audience : null, status: r.status,
    closesOn: dateOf(r.closes_on), openedAt: ts(r.opened_at),
    closedAt: ts(r.closed_at), invitedCount: p ? r.invited_count : null,
    responseCount: p ? r.response_count : null,
    minGroupSize: r.min_group_size,
    myStatus: !m.invited ? null : m.responded ? "responded"
      : "not-responded", note: ANONYMITY_NOTE };
}

/** Owner and hr see every survey; others the ones they are invited to. */
async function seen(ctx: ReqCtx, r: SurveyRow) {
  return isPayroll(ctx) || (await mine(ctx, r.id)).invited;
}

export async function listSurveys(ctx: ReqCtx) {
  const rows = await ctx.tx.query<SurveyRow>(
    `${SELECT} ORDER BY s.created_at, s.id`, [co(ctx)]);
  const items: Survey[] = [];
  for (const r of rows) {
    if (await seen(ctx, r)) items.push(await toSurvey(ctx, r));
  }
  return { items };
}

export async function getSurvey(ctx: IdCtx) {
  const r = await surveyRow(ctx, ctx.params.id);
  if (!(await seen(ctx, r))) throw new ApiError("NOT_FOUND");
  return toSurvey(ctx, r);
}

export async function createSurvey(ctx: ReqCtx<SurveyCreate>) {
  const b = ctx.body;
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO surveys (id, company_id, title, questions, audience,
       status, closes_on, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, 'draft', $6, $7, $8)`,
    [id, co(ctx), b.title, JSON.stringify(b.questions),
      JSON.stringify(b.audience), b.closesOn ?? null, ctx.user!.id,
      nowIso(ctx)]);
  await audit(ctx, "survey.created", "survey", id);
  return toSurvey(ctx, await surveyRow(ctx, id));
}

export async function updateSurvey(ctx: IdCtx<SurveyUpdate>) {
  const r = await surveyRow(ctx, ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("SURVEY_NOT_DRAFT");
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE surveys SET title = $3, questions = $4, audience = $5,
       closes_on = $6 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, b.title ?? r.title,
      JSON.stringify(b.questions ?? r.questions),
      JSON.stringify(b.audience ?? r.audience),
      b.closesOn ?? dateOf(r.closes_on)]);
  await audit(ctx, "survey.updated", "survey", r.id,
    { changed: changedKeys(b) });
  return toSurvey(ctx, await surveyRow(ctx, r.id));
}

/** Active employees with an active login inside the audience now. */
async function invitees(ctx: ReqCtx, a: Audience): Promise<string[]> {
  const logins = await ctx.tx.query<{ employee_id: string; role: Role }>(
    `SELECT employee_id, role FROM memberships WHERE company_id = $1
     AND employee_id IS NOT NULL AND revoked_at IS NULL`, [co(ctx)]);
  const role = new Map(logins.map((l) => [l.employee_id, l.role]));
  return (await people(ctx.tx, co(ctx), today(ctx))).filter((p) =>
    p.active && role.has(p.employeeId) && inAudience(a, {
      employeeId: p.employeeId, departmentId: p.departmentId,
      role: role.get(p.employeeId)! })).map((p) => p.employeeId);
}

/** Draft only; writes the invited set; snapshots the minimum. */
export async function openSurvey(ctx: IdCtx) {
  const r = await surveyRow(ctx, ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("SURVEY_NOT_DRAFT");
  const who = await invitees(ctx, r.audience);
  if (who.length === 0) throw new ApiError("SURVEY_EMPTY_AUDIENCE");
  for (const e of who) {
    await ctx.tx.query(`INSERT INTO survey_invitees (company_id, survey_id,
      employee_id) VALUES ($1, $2, $3)`, [co(ctx), r.id, e]);
  }
  const min = (await getTalentSettings(ctx.tx, co(ctx))).surveyMinGroupSize;
  await ctx.tx.query(
    `UPDATE surveys SET status = 'open', min_group_size = $3,
       invited_count = $4, opened_at = $5 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, min, who.length, nowIso(ctx)]);
  await audit(ctx, "survey.opened", "survey", r.id,
    { invitedCount: who.length });
  return toSurvey(ctx, await surveyRow(ctx, r.id));
}

export async function closeSurvey(ctx: IdCtx) {
  const r = await surveyRow(ctx, ctx.params.id, true);
  if (r.status !== "open") throw new ApiError("SURVEY_NOT_OPEN");
  await ctx.tx.query(`UPDATE surveys SET status = 'closed', closed_at = $3
    WHERE company_id = $1 AND id = $2`, [co(ctx), r.id, nowIso(ctx)]);
  await audit(ctx, "survey.closed", "survey", r.id,
    { responseCount: r.response_count });
  return toSurvey(ctx, await surveyRow(ctx, r.id));
}
