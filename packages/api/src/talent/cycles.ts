import type {
  AppraisalCycle,
  AppraisalCycleCreate,
  AppraisalCycleUpdate,
  AppraisalQuestion,
  CycleStatus,
  ScaleLevel,
} from "@payroll/contract";
import { isoTimestamp, type Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { changedKeys, co, found, nowIso, today, type IdCtx } from "./ctx";
import { people } from "./people";
import { loadScale } from "./scales";
import { getTalentSettings } from "./settings";

export interface CycleRow {
  id: string; name: string; period_start: unknown; period_end: unknown;
  status: CycleStatus; rating_scale_id: string; scale: ScaleLevel[] | null;
  self_review: boolean; peer_review: { enabled: boolean; maxPeers: number };
  questions: AppraisalQuestion[];
  participants: { allActive: true } | { departmentIds: string[] };
  due_dates: { self?: string; manager?: string; peer?: string };
  peer_min_count: number | null; created_by: string; created_at: string;
  opened_at: string | null; closed_at: string | null; participant_count: number;
}

const dateOf = (v: unknown) => v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
const ts = (v: string | null) => v === null ? null : isoTimestamp(v);

const SELECT = `SELECT c.*, (SELECT count(*)::int FROM appraisals a
  WHERE a.company_id = c.company_id AND a.cycle_id = c.id)
  AS participant_count FROM appraisal_cycles c WHERE c.company_id = $1`;

export function toCycle(r: CycleRow): AppraisalCycle {
  return { id: r.id, name: r.name, periodStart: dateOf(r.period_start),
    periodEnd: dateOf(r.period_end), status: r.status,
    ratingScaleId: r.rating_scale_id, scale: r.scale,
    selfReview: r.self_review, peerReview: r.peer_review,
    questions: r.questions, participants: r.participants,
    dueDates: r.due_dates, participantCount: r.participant_count,
    createdBy: r.created_by, createdAt: isoTimestamp(r.created_at),
    openedAt: ts(r.opened_at), closedAt: ts(r.closed_at) };
}

export async function cycleRow(tx: Db, c: string, id: string)
  : Promise<CycleRow> {
  const [r] = await tx.query<CycleRow>(`${SELECT} AND c.id = $2`, [c, id]);
  return found(r);
}

export async function listCycles(ctx: ReqCtx) {
  const rows = await ctx.tx.query<CycleRow>(
    `${SELECT} ORDER BY c.created_at, c.id`, [co(ctx)]);
  return { items: rows.map(toCycle) };
}

export async function getCycle(ctx: IdCtx) {
  return toCycle(await cycleRow(ctx.tx, co(ctx), ctx.params.id));
}

export async function createCycle(ctx: ReqCtx<AppraisalCycleCreate>) {
  const b = ctx.body;
  await loadScale(ctx.tx, co(ctx), b.ratingScaleId);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO appraisal_cycles (id, company_id, name, period_start,
       period_end, status, rating_scale_id, self_review, peer_review,
       questions, participants, due_dates, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, 'draft', $6, $7, $8, $9, $10, $11, $12,
       $13)`,
    [id, co(ctx), b.name, b.periodStart, b.periodEnd, b.ratingScaleId,
      b.selfReview, JSON.stringify(b.peerReview),
      JSON.stringify(b.questions), JSON.stringify(b.participants),
      JSON.stringify(b.dueDates ?? {}), ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "appraisal.cycle.created", "appraisal-cycle", id);
  return toCycle(await cycleRow(ctx.tx, co(ctx), id));
}

/** Draft only; the merged result must still be a valid cycle. */
export async function updateCycle(ctx: IdCtx<AppraisalCycleUpdate>) {
  const r = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  if (r.status !== "draft") throw new ApiError("CYCLE_NOT_DRAFT");
  const c = toCycle(r);
  const b = ctx.body;
  const m: AppraisalCycle = { ...c };
  const set = m as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(b)) if (v !== undefined) set[k] = v;
  if (m.periodEnd < m.periodStart) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["body.periodEnd"] });
  }
  if (b.ratingScaleId !== undefined) {
    await loadScale(ctx.tx, co(ctx), b.ratingScaleId);
  }
  await ctx.tx.query(
    `UPDATE appraisal_cycles SET name = $3, period_start = $4,
       period_end = $5, rating_scale_id = $6, self_review = $7,
       peer_review = $8, questions = $9, participants = $10, due_dates = $11
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, m.name, m.periodStart, m.periodEnd, m.ratingScaleId,
      m.selfReview, JSON.stringify(m.peerReview), JSON.stringify(m.questions),
      JSON.stringify(m.participants), JSON.stringify(m.dueDates ?? {})]);
  await audit(ctx, "appraisal.cycle.updated", "appraisal-cycle", r.id,
    { changed: changedKeys(b) });
  return toCycle(await cycleRow(ctx.tx, co(ctx), r.id));
}

/** Active employees joined by the period end, matching participants. */
async function participantsOf(ctx: ReqCtx, r: CycleRow) {
  const end = dateOf(r.period_end);
  const deps = "departmentIds" in r.participants
    ? new Set(r.participants.departmentIds) : null;
  return (await people(ctx.tx, co(ctx), today(ctx))).filter((p) =>
    p.active && p.joiningDate <= end &&
    (deps === null || (p.departmentId !== null && deps.has(p.departmentId))));
}

/** Snapshots the scale, the peer minimum and each manager. */
export async function openCycle(ctx: IdCtx) {
  const r = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  // Two opens at once: the second waits here and sees `open`.
  await ctx.tx.query(`SELECT 1 FROM appraisal_cycles WHERE company_id = $1
    AND id = $2 FOR UPDATE`, [co(ctx), r.id]);
  const cur = await cycleRow(ctx.tx, co(ctx), r.id);
  if (cur.status !== "draft") throw new ApiError("CYCLE_NOT_DRAFT");
  const scale = await loadScale(ctx.tx, co(ctx), cur.rating_scale_id);
  if (scale.status !== "active") throw new ApiError("SCALE_RETIRED");
  const who = await participantsOf(ctx, cur);
  if (who.length === 0) throw new ApiError("NO_PARTICIPANTS");
  const min = (await getTalentSettings(ctx.tx, co(ctx))).peerReviewMinCount;
  for (const p of who) {
    await ctx.tx.query(
      `INSERT INTO appraisals (id, company_id, cycle_id, employee_id,
         manager_employee_id) VALUES ($1, $2, $3, $4, $5)`,
      [ctx.deps.newId(), co(ctx), r.id, p.employeeId, p.managerId]);
  }
  await ctx.tx.query(
    `UPDATE appraisal_cycles SET status = 'open', scale = $3,
       peer_min_count = $4, opened_at = $5 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, JSON.stringify(scale.levels), min, nowIso(ctx)]);
  await audit(ctx, "appraisal.cycle.opened", "appraisal-cycle", r.id,
    { participantCount: who.length });
  return toCycle(await cycleRow(ctx.tx, co(ctx), r.id));
}
