import type {
  DevicePunchDecline,
  DevicePunchImport,
  DevicePunchMatch,
  DevicePunchQuery,
} from "@payroll/contract";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { audit, co, nowIso } from "../time/ctx";
import { writeDeviceAttendance } from "../time/device-attendance";
import { assertInEmployment } from "../time/employment";
import {
  awaitingPunch,
  insertPunch,
  toDevicePunch,
  type DevicePunchRow,
} from "../time/device-punches";

type IdCtx<B> = ReqCtx<B, unknown, { id: string }>;

/** New punches wait as `awaiting-match`; repeats are counted, not kept. */
async function importPunches(ctx: ReqCtx<DevicePunchImport>) {
  const items: DevicePunchRow[] = [];
  let duplicates = 0;
  for (const p of ctx.body.punches) {
    const r = await insertPunch(ctx.tx, { id: ctx.deps.newId(),
      companyId: co(ctx), userId: ctx.user!.id, now: nowIso(ctx), p });
    if (r === null) duplicates += 1;
    else items.push(r);
  }
  await audit(ctx, "device-punches.imported", "device-punch-import", null,
    { count: items.length, duplicateCount: duplicates });
  return { created: items.length, duplicates,
    items: items.map(toDevicePunch) };
}

async function list(ctx: ReqCtx<unknown, DevicePunchQuery>) {
  const rows = await ctx.tx.query<DevicePunchRow>(
    `SELECT * FROM device_punches WHERE company_id = $1
       AND ($2::text IS NULL OR status = $2)
     ORDER BY at, device_code, id`, [co(ctx), ctx.query.status ?? null]);
  return { items: rows.map(toDevicePunch) };
}

async function match(ctx: IdCtx<DevicePunchMatch>) {
  const r = await awaitingPunch(ctx.tx, co(ctx), ctx.params.id);
  await assertInEmployment(ctx.tx, co(ctx), ctx.body.employeeId, r.at);
  const [u] = await ctx.tx.query<DevicePunchRow>(
    `UPDATE device_punches SET status = 'matched', employee_id = $3,
       decided_by = $4, decided_at = $5
     WHERE company_id = $1 AND id = $2 RETURNING *`,
    [co(ctx), r.id, ctx.body.employeeId, ctx.user!.id, nowIso(ctx)]);
  const a = await writeDeviceAttendance(ctx.tx, r, {
    companyId: co(ctx), employeeId: ctx.body.employeeId,
    actorId: ctx.user!.id, now: nowIso(ctx), newId: ctx.deps.newId });
  await audit(ctx, "device-punch.matched", "device-punch", r.id,
    { employeeId: ctx.body.employeeId, attendanceId: a.attendanceId });
  return toDevicePunch(u!);
}

/** The reason is kept on the punch, never in the audit row. */
async function decline(ctx: IdCtx<DevicePunchDecline>) {
  const r = await awaitingPunch(ctx.tx, co(ctx), ctx.params.id);
  const [u] = await ctx.tx.query<DevicePunchRow>(
    `UPDATE device_punches SET status = 'declined', decline_reason = $3,
       decided_by = $4, decided_at = $5
     WHERE company_id = $1 AND id = $2 RETURNING *`,
    [co(ctx), r.id, ctx.body.reason, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "device-punch.declined", "device-punch", r.id);
  return toDevicePunch(u!);
}

export function registerTimeDeviceRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "importDevicePunches", importPunches);
  register(app, deps, "listDevicePunches", list);
  register(app, deps, "matchDevicePunch", match);
  register(app, deps, "declineDevicePunch", decline);
}
