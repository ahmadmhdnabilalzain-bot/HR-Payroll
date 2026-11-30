import { staffingCheck, type StaffingDay } from "@payroll/engine";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import {
  departmentDays,
  loadPeople,
  staffingMinimums,
} from "../time/availability";
import { co } from "../time/ctx";
import { assertRange } from "../time/range";

type Range = { from: string; to: string; departmentId?: string };

/**
 * Days below a department's minimum on duty (LEA-015), worked out by
 * the engine's `staffingCheck` from the same roster and leave facts as
 * the availability counts. Owner and hr: every department; a manager:
 * their own only. Never blocks anything.
 */
async function staffingFlags(ctx: ReqCtx<unknown, Range>) {
  const q = ctx.query;
  assertRange(q.from, q.to);
  const t = ctx.tenant!;
  const people = await loadPeople(ctx.tx, co(ctx));
  const mine = people.find((p) => p.id === t.employeeId)?.department_id;
  const all = t.role === "owner" || t.role === "hr";
  const dept = q.departmentId ?? (all ? undefined : mine ?? "none");
  if (!all && dept !== mine) return { items: [] };
  const group = people.filter((p) => dept === undefined ||
    p.department_id === dept);
  const mins = await staffingMinimums(ctx.tx, co(ctx));
  const minimums = [...mins].flatMap(([departmentId, min]) =>
    min === null ? [] : [{ departmentId, roleId: null, shiftId: null,
      min }]);
  const name = new Map(people.map((p) => [p.id, p.full_name]));
  const ref = (id: string) => ({ id, name: name.get(id) ?? "" });
  const days = await departmentDays(ctx.tx, co(ctx), group, q.from, q.to);
  const input: StaffingDay[] = days.map((d) => ({ date: d.date,
    departmentId: d.departmentId,
    headcount: group.filter((p) => p.department_id === d.departmentId &&
      p.joining_date <= d.date && (p.last_working_date === null ||
      p.last_working_date >= d.date)).length,
    rostered: d.scheduled.map((id) => ({ id, roleId: null,
      shiftId: null })), onLeave: d.onLeave }));
  return { items: staffingCheck(input, minimums).map((f) => ({
    code: f.code, date: f.date, departmentId: f.departmentId,
    scope: f.scope, minimum: f.minimum, available: f.available,
    shortBy: f.shortBy, headcount: f.headcount,
    onLeave: f.onLeaveIds.map(ref), rostered: f.rosteredIds.map(ref) })) };
}

export function registerTimeStaffingRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listStaffingFlags", staffingFlags);
}
