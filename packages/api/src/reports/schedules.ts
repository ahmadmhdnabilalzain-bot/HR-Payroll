import type { Cadence, ReportSchedule } from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { dubaiDate } from "../time/dubai";
import { loadDefinition } from "./definitions";
import { nextRunOn } from "./next-run";

export interface ScheduleRow { id: string; definition_id: string;
  cadence: Cadence; format: "csv" | "pdf"; active: boolean;
  next_run_on: string; paused_reason: ReportSchedule["pausedReason"];
  created_by: string; created_at: string }

export const toSchedule = (r: ScheduleRow): ReportSchedule => ({ id: r.id,
  definitionId: r.definition_id, cadence: r.cadence, format: r.format,
  active: r.active, nextRunOn: r.next_run_on, pausedReason: r.paused_reason,
  createdBy: r.created_by, createdAt: r.created_at });

export async function listSchedules(ctx: ReqCtx) {
  const rows = await ctx.tx.query<ScheduleRow>(`SELECT * FROM
    report_schedules WHERE company_id = $1 ORDER BY created_at, id`,
  [ctx.tenant!.companyId]);
  return { items: rows.map(toSchedule) };
}

async function audit(ctx: ReqCtx, action: string, id: string) {
  await ownerAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "report-schedule", entityId: id, data: { scheduleId: id } });
}

export async function createSchedule(ctx: ReqCtx<{ definitionId: string;
  cadence: Cadence; format: "csv" | "pdf" }>): Promise<ReportSchedule> {
  const c = ctx.tenant!.companyId;
  const d = await loadDefinition(ctx.tx, c, ctx.body.definitionId);
  if (d.status === "archived") throw new ApiError("DEFINITION_ARCHIVED");
  const today = dubaiDate(ctx.deps.now());
  const [r] = await ctx.tx.query<ScheduleRow>(`INSERT INTO report_schedules
      (id, company_id, definition_id, cadence, format, active, next_run_on,
      created_by, created_at) VALUES ($1, $2, $3, $4, $5, true, $6, $7, $8)
    RETURNING *`, [ctx.deps.newId(), c, d.id,
    JSON.stringify(ctx.body.cadence), ctx.body.format,
    nextRunOn(ctx.body.cadence, today), ctx.user!.id,
    ctx.deps.now().toISOString()]);
  await audit(ctx, "report.schedule-created", r!.id);
  return toSchedule(r!);
}

export async function updateSchedule(ctx: ReqCtx<{ cadence?: Cadence;
  format?: "csv" | "pdf"; active?: boolean }, unknown, { id: string }>)
  : Promise<ReportSchedule> {
  const c = ctx.tenant!.companyId;
  const [cur] = await ctx.tx.query<ScheduleRow>(`SELECT * FROM
    report_schedules WHERE company_id = $1 AND id = $2 FOR UPDATE`,
  [c, ctx.params.id]);
  if (cur === undefined) throw new ApiError("NOT_FOUND");
  const cadence = ctx.body.cadence ?? cur.cadence;
  const active = ctx.body.active ?? cur.active;
  const next = ctx.body.cadence === undefined ? cur.next_run_on
    : nextRunOn(cadence, dubaiDate(ctx.deps.now()));
  const [r] = await ctx.tx.query<ScheduleRow>(`UPDATE report_schedules SET
      cadence = $3, format = $4, active = $5, next_run_on = $6,
      paused_reason = CASE WHEN $5 THEN NULL ELSE paused_reason END
    WHERE company_id = $1 AND id = $2 RETURNING *`, [c, cur.id,
    JSON.stringify(cadence), ctx.body.format ?? cur.format, active, next]);
  await audit(ctx, "report.schedule-updated", cur.id);
  return toSchedule(r!);
}
