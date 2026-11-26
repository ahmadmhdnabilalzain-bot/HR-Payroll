import type {
  CheckInCreate,
  Goal,
  KpiCreate,
  KpiReadingCreate,
  KpiUpdate,
  OkrStatus,
} from "@payroll/contract";
import { addCheckIn, getGoal } from "../goals/goals";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { changedKeys, co, nowIso, today } from "./ctx";
import type { IdCtx } from "./ctx";
import { parseDecimal } from "./decimal";
import { fullKpi, KPI_SELECT, kpiRow, summaries, type KpiRow } from
  "./kpi-rows";
import { assertEdits, managers, samePeriod, seesEmployee, type Managers }
  from "./okr-access";
import { visibleObjective } from "./objectives";

/** Plan 8's goal by id, 404 when the caller may not see it. */
export function loadGoal(ctx: ReqCtx, goalId: string): Promise<Goal> {
  return getGoal({ ...ctx, params: { id: goalId } });
}

/** Plan 8's check-in logic (permissions, GOAL_CLOSED, audit). */
export function addGoalCheckIn(ctx: ReqCtx, goalId: string,
  body: CheckInCreate): Promise<Goal> {
  return addCheckIn({ ...ctx, params: { id: goalId }, body });
}

const PUBLIC = ["company", "department"];

export function kpiVisible(ctx: ReqCtx, m: Managers, r: KpiRow) {
  return PUBLIC.includes(r.objective_level ?? "") ||
    seesEmployee(ctx, m, r.owner_employee_id);
}

async function visibleKpi(ctx: ReqCtx, id: string) {
  const r = await kpiRow(ctx, id);
  const m = await managers(ctx);
  if (!kpiVisible(ctx, m, r)) throw new ApiError("NOT_FOUND");
  return { r, m };
}

type KpiQ = { ownerEmployeeId?: string; objectiveId?: string;
  goalId?: string; year?: number; status?: OkrStatus };

export async function listKpis(ctx: ReqCtx<unknown, KpiQ>) {
  const q = ctx.query;
  const m = await managers(ctx);
  const rows = (await ctx.tx.query<KpiRow>(
    `${KPI_SELECT} ORDER BY k.created_at, k.id`, [co(ctx)])).filter((r) =>
    kpiVisible(ctx, m, r) &&
    (q.ownerEmployeeId === undefined ||
      r.owner_employee_id === q.ownerEmployeeId) &&
    (q.objectiveId === undefined || r.objective_id === q.objectiveId) &&
    (q.goalId === undefined || r.goal_id === q.goalId) &&
    (q.year === undefined || r.year === q.year) &&
    (q.status === undefined || r.status === q.status));
  return { items: await summaries(ctx, rows) };
}

export async function getKpi(ctx: IdCtx) {
  await visibleKpi(ctx, ctx.params.id);
  return fullKpi(ctx, ctx.params.id);
}

/** The owner employee: given, else the caller's (422 if none). */
function ownerOf(ctx: ReqCtx, given: string | undefined): string {
  const own = ctx.tenant!.employeeId;
  if (given !== undefined) {
    if (ctx.tenant!.role === "employee" && given !== own) {
      throw new ApiError("FORBIDDEN");
    }
    return given;
  }
  if (own === null) throw new ApiError("OWNER_REQUIRED");
  return own;
}

async function checkLinks(ctx: ReqCtx, owner: string,
  period: { year: number; quarter: number | null },
  objectiveId: string | null, goalId: string | null) {
  if (objectiveId !== null) {
    const o = await visibleObjective(ctx, objectiveId);
    if (!samePeriod(o, period)) throw new ApiError("PERIOD_MISMATCH");
  }
  if (goalId !== null) {
    const g = await loadGoal(ctx, goalId);
    if (g.employeeId !== owner) throw new ApiError("GOAL_OWNER_MISMATCH");
  }
}

export async function createKpi(ctx: ReqCtx<KpiCreate>) {
  const b = ctx.body;
  const owner = ownerOf(ctx, b.ownerEmployeeId);
  assertEdits(ctx, await managers(ctx), owner);
  await checkLinks(ctx, owner, b.period, b.objectiveId ?? null,
    b.goalId ?? null);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO kpis (id, company_id, title, unit, direction,
       baseline_scaled, target_scaled, owner_employee_id, objective_id,
       goal_id, year, quarter, status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active',
       $13, $14)`,
    [id, co(ctx), b.title, b.unit, b.direction,
      parseDecimal(b.baseline).toString(), parseDecimal(b.target).toString(),
      owner, b.objectiveId ?? null, b.goalId ?? null, b.period.year,
      b.period.quarter, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "kpi.created", "kpi", id);
  return fullKpi(ctx, id);
}

export async function updateKpi(ctx: IdCtx<KpiUpdate>) {
  const { r, m } = await visibleKpi(ctx, ctx.params.id);
  assertEdits(ctx, m, r.owner_employee_id);
  const b = ctx.body;
  const pick = <T>(v: T | undefined, old: T) => v === undefined ? old : v;
  const objectiveId = pick(b.objectiveId, r.objective_id);
  const goalId = pick(b.goalId, r.goal_id);
  await checkLinks(ctx, r.owner_employee_id,
    { year: r.year, quarter: r.quarter },
    b.objectiveId === undefined ? null : objectiveId,
    b.goalId === undefined ? null : goalId);
  await ctx.tx.query(
    `UPDATE kpis SET title = $3, target_scaled = $4, status = $5,
       goal_id = $6, objective_id = $7 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, pick(b.title, r.title),
      b.target === undefined ? r.target_scaled.toString()
        : parseDecimal(b.target).toString(), pick(b.status, r.status),
      goalId, objectiveId]);
  await audit(ctx, "kpi.updated", "kpi", r.id,
    { changed: changedKeys(b) });
  return fullKpi(ctx, r.id);
}

/** A reading; with `checkInGoal` also a Plan 8 goal check-in. */
export async function addKpiReading(ctx: IdCtx<KpiReadingCreate>) {
  const { r, m } = await visibleKpi(ctx, ctx.params.id);
  assertEdits(ctx, m, r.owner_employee_id);
  const b = ctx.body;
  if (b.checkInGoal === true && r.goal_id === null) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["body.checkInGoal"] });
  }
  if (r.status !== "active") throw new ApiError("KPI_CLOSED");
  if (b.asOf > today(ctx)) throw new ApiError("READING_IN_FUTURE");
  await ctx.tx.query(
    `INSERT INTO kpi_readings (id, company_id, kpi_id, value_scaled, as_of,
       note, author_user_id, at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [ctx.deps.newId(), co(ctx), r.id, parseDecimal(b.value).toString(),
      b.asOf, b.note ?? null, ctx.user!.id, nowIso(ctx)]);
  const out = await fullKpi(ctx, r.id);
  if (b.checkInGoal === true) {
    if (out.progress === null) throw new ApiError("KPI_NO_PROGRESS");
    // A GOAL_CLOSED here rolls the whole request back (one transaction).
    await addGoalCheckIn(ctx, r.goal_id!, { progress: out.progress,
      note: `KPI ${r.title}: ${b.value} ${r.unit}` });
  }
  await audit(ctx, "kpi.reading.added", "kpi", r.id,
    { asOf: b.asOf, goalCheckIn: b.checkInGoal === true });
  return out;
}
