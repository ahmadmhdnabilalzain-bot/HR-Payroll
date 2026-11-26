import type { Kpi, KpiSummary, OkrStatus } from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { co, found } from "./ctx";
import { formatDecimal } from "./decimal";
import { kpiProgress } from "./kpi-progress";
import { personRefs } from "./people";

export interface KpiRow {
  id: string; title: string; unit: string;
  direction: "increase" | "decrease"; baseline_scaled: bigint | string;
  target_scaled: bigint | string; owner_employee_id: string;
  objective_id: string | null; goal_id: string | null; year: number;
  quarter: number | null; status: OkrStatus; created_by: string;
  created_at: string;
  /** Level of the attached objective (company items are public). */
  objective_level: string | null;
}

interface ReadingRow {
  id: string; kpi_id: string; value_scaled: bigint | string;
  as_of: unknown; note: string | null; author_user_id: string; at: string;
}

export const KPI_SELECT = `SELECT k.*, o.level AS objective_level
  FROM kpis k LEFT JOIN objectives o
    ON o.company_id = k.company_id AND o.id = k.objective_id
  WHERE k.company_id = $1`;

const dec = (v: bigint | string) => formatDecimal(BigInt(v));
const dateOf = (v: unknown) => v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

export async function kpiRow(ctx: ReqCtx, id: string): Promise<KpiRow> {
  const [r] = await ctx.tx.query<KpiRow>(`${KPI_SELECT} AND k.id = $2`,
    [co(ctx), id]);
  return found(r);
}

/** Readings of the given KPIs, newest first (asOf, then at). */
async function readingsOf(ctx: ReqCtx, ids: string[]) {
  if (ids.length === 0) return [];
  return ctx.tx.query<ReadingRow>(
    `SELECT * FROM kpi_readings WHERE company_id = $1
     AND kpi_id = ANY($2::uuid[]) ORDER BY as_of DESC, at DESC, id DESC`,
    [co(ctx), ids]);
}

function summary(r: KpiRow, latest: ReadingRow | undefined,
  owner: { employeeId: string; name: string }): KpiSummary {
  const k = { baseline: dec(r.baseline_scaled), target: dec(r.target_scaled),
    direction: r.direction };
  const current = latest === undefined ? null : dec(latest.value_scaled);
  return { id: r.id, title: r.title, unit: r.unit, ...k, current,
    progress: kpiProgress(k, current), owner, objectiveId: r.objective_id,
    goalId: r.goal_id, period: { year: r.year, quarter: r.quarter },
    status: r.status,
    lastReadingOn: latest === undefined ? null : dateOf(latest.as_of) };
}

/** Summaries for the given rows, in their order. */
export async function summaries(ctx: ReqCtx, rows: KpiRow[])
  : Promise<KpiSummary[]> {
  const reads = await readingsOf(ctx, rows.map((r) => r.id));
  const refs = await personRefs(ctx.tx, co(ctx),
    rows.map((r) => r.owner_employee_id));
  return rows.map((r) => summary(r, reads.find((x) => x.kpi_id === r.id),
    refs.get(r.owner_employee_id)!));
}

export async function fullKpi(ctx: ReqCtx, id: string): Promise<Kpi> {
  const r = await kpiRow(ctx, id);
  const reads = await readingsOf(ctx, [id]);
  const [s] = await summaries(ctx, [r]);
  return { ...s!, readings: reads.map((x) => ({ id: x.id,
    value: dec(x.value_scaled), asOf: dateOf(x.as_of), note: x.note,
    authorUserId: x.author_user_id, at: isoTimestamp(x.at) })),
    createdBy: r.created_by, createdAt: isoTimestamp(r.created_at) };
}
