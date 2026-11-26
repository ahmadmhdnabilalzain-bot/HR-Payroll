import type {
  Objective,
  ObjectiveCreate,
  ObjectiveUpdate,
} from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { changedKeys, co, found, isPayroll, nowIso, type IdCtx } from
  "./ctx";
import { KPI_SELECT, summaries, type KpiRow } from "./kpi-rows";
import { objectiveProgress } from "./kpi-progress";
import { assertEdits, managers, samePeriod, seesEmployee, type Managers }
  from "./okr-access";
import { personRefs } from "./people";

interface ObjRow {
  id: string; title: string; description: string | null;
  level: "company" | "department" | "employee";
  department_id: string | null; employee_id: string | null;
  owner_employee_id: string | null; year: number; quarter: number | null;
  parent_id: string | null; status: "active" | "achieved" | "dropped";
  created_by: string; created_at: string;
}

const SELECT = "SELECT * FROM objectives WHERE company_id = $1";

const seen = (ctx: ReqCtx, m: Managers, o: ObjRow) =>
  o.level !== "employee" || seesEmployee(ctx, m, o.employee_id!);

async function objRow(ctx: ReqCtx, id: string): Promise<ObjRow> {
  const [r] = await ctx.tx.query<ObjRow>(`${SELECT} AND id = $2`,
    [co(ctx), id]);
  return found(r);
}

/** An objective the caller may see (else 404), with its period. */
export async function visibleObjective(ctx: ReqCtx, id: string) {
  const o = await objRow(ctx, id);
  if (!seen(ctx, await managers(ctx), o)) throw new ApiError("NOT_FOUND");
  return { ...o, year: o.year, quarter: o.quarter };
}

async function toObjectives(ctx: ReqCtx, rows: ObjRow[])
  : Promise<Objective[]> {
  const kpis = rows.length === 0 ? [] : await ctx.tx.query<KpiRow>(
    `${KPI_SELECT} AND k.objective_id = ANY($2::uuid[])
     ORDER BY k.created_at, k.id`, [co(ctx), rows.map((r) => r.id)]);
  const krs = await summaries(ctx, kpis);
  const refs = await personRefs(ctx.tx, co(ctx), rows
    .map((r) => r.owner_employee_id).filter((x): x is string => x !== null));
  return rows.map((o) => {
    const mine = krs.filter((k) => k.objectiveId === o.id);
    return { id: o.id, title: o.title, description: o.description,
      level: o.level, departmentId: o.department_id,
      employeeId: o.employee_id,
      owner: o.owner_employee_id === null ? null
        : refs.get(o.owner_employee_id) ?? null,
      period: { year: o.year, quarter: o.quarter }, parentId: o.parent_id,
      status: o.status, progress: objectiveProgress(mine), keyResults: mine,
      createdBy: o.created_by, createdAt: isoTimestamp(o.created_at) };
  });
}

type ObjQ = { level?: string; departmentId?: string; employeeId?: string;
  year?: number; quarter?: number };

export async function listObjectives(ctx: ReqCtx<unknown, ObjQ>) {
  const q = ctx.query;
  const m = await managers(ctx);
  const rows = (await ctx.tx.query<ObjRow>(
    `${SELECT} ORDER BY year, quarter NULLS FIRST, created_at, id`,
    [co(ctx)])).filter((o) => seen(ctx, m, o) &&
    (q.level === undefined || o.level === q.level) &&
    (q.departmentId === undefined || o.department_id === q.departmentId) &&
    (q.employeeId === undefined || o.employee_id === q.employeeId) &&
    (q.year === undefined || o.year === q.year) &&
    (q.quarter === undefined || o.quarter === q.quarter));
  return { items: await toObjectives(ctx, rows) };
}

export async function getObjective(ctx: IdCtx) {
  const o = await visibleObjective(ctx, ctx.params.id);
  return (await toObjectives(ctx, [o]))[0]!;
}

/** Company and department: owner, hr. Employee: also self, manager. */
function assertWrites(ctx: ReqCtx, m: Managers, level: string,
  employeeId: string | null) {
  if (level !== "employee") {
    if (!isPayroll(ctx)) throw new ApiError("FORBIDDEN");
    return;
  }
  assertEdits(ctx, m, employeeId!);
}

function subjectOf(ctx: ReqCtx, b: ObjectiveCreate): string | null {
  if (b.level !== "employee") return null;
  const own = ctx.tenant!.employeeId;
  const id = b.employeeId ?? own;
  if (id === null) throw new ApiError("OWNER_REQUIRED");
  if (ctx.tenant!.role === "employee" && id !== own) {
    throw new ApiError("FORBIDDEN");
  }
  return id;
}

export async function createObjective(ctx: ReqCtx<ObjectiveCreate>) {
  const b = ctx.body;
  const m = await managers(ctx);
  const employeeId = subjectOf(ctx, b);
  assertWrites(ctx, m, b.level, employeeId);
  if (b.parentId !== undefined) {
    const p = await objRow(ctx, b.parentId).catch(() => null);
    if (p === null || !seen(ctx, m, p) || !samePeriod(p, b.period)) {
      throw new ApiError("PARENT_INVALID");
    }
  }
  const owner = b.ownerEmployeeId ?? employeeId ?? ctx.tenant!.employeeId;
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO objectives (id, company_id, title, description, level,
       department_id, employee_id, owner_employee_id, year, quarter,
       parent_id, status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'active', $12,
       $13)`,
    [id, co(ctx), b.title, b.description ?? null, b.level,
      b.departmentId ?? null, employeeId, owner, b.period.year,
      b.period.quarter, b.parentId ?? null, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "objective.created", "objective", id);
  return (await toObjectives(ctx, [await objRow(ctx, id)]))[0]!;
}

export async function updateObjective(ctx: IdCtx<ObjectiveUpdate>) {
  const o = await visibleObjective(ctx, ctx.params.id);
  assertWrites(ctx, await managers(ctx), o.level, o.employee_id);
  const b = ctx.body;
  const pick = <T>(v: T | undefined, old: T) => v === undefined ? old : v;
  await ctx.tx.query(
    `UPDATE objectives SET title = $3, description = $4,
       owner_employee_id = $5, status = $6 WHERE company_id = $1
     AND id = $2`, [co(ctx), o.id, pick(b.title, o.title),
      pick(b.description, o.description),
      pick(b.ownerEmployeeId, o.owner_employee_id), pick(b.status, o.status)]);
  await audit(ctx, "objective.updated", "objective", o.id,
    { changed: changedKeys(b) });
  return (await toObjectives(ctx, [await objRow(ctx, o.id)]))[0]!;
}
