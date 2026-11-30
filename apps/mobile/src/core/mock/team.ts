import {
  AS_OF, employeeById, expiryFeed, needsAction, teamToday, waitingOnHr,
  type DayStatus, type ExpiryRow,
} from "@payroll/demo-data";
import type {
  ExpiryView, TeamTodayRowView, WaitingView,
} from "../views";
import { biOf, nameBi, titleOfEmployee } from "./bi";
import type { MockCtx } from "./ctx";
import { requireRole } from "./people";

function sinceOf(ctx: MockCtx, employeeId: string): string | null {
  const day = ctx.c.attendance.find((a) => a.employeeId === employeeId
    && a.date === AS_OF);
  return day?.clockIn === null || day === undefined ? null
    : day.clockIn.slice(11, 16);
}

const DAY: Record<DayStatus | "no-record", TeamTodayRowView["status"]> = {
  present: "present", leave: "leave", "absent-unpaid": "absent",
  "no-record": "no-record" };

export function teamTodayOf(ctx: MockCtx, id: string)
  : TeamTodayRowView[] {
  requireRole(ctx, id, ["manager"]);
  return teamToday(ctx.c, id).map((r) => ({ employeeId: r.employeeId,
    name: nameBi(ctx.c, r.employeeId),
    title: titleOfEmployee(ctx.c, r.employeeId), status: DAY[r.status],
    since: r.status === "present" ? sinceOf(ctx, r.employeeId) : null }));
}

export function waitingOf(ctx: MockCtx, id: string): WaitingView[] {
  requireRole(ctx, id, ["hr", "gm"]);
  return waitingOnHr(ctx.c).map((w) => ({ id: w.id,
    type: biOf(w.display.type), title: biOf(w.title), dueOn: w.dueOn,
    sla: w.sla, webPath: `waiting/${w.id}` }));
}

type Bucket = ExpiryView["bucket"];

function bucketOf(r: ExpiryRow): Bucket {
  if (r.bucket === "later") {
    throw new Error(`expiry ${r.id} is not due for action`);
  }
  return r.bucket;
}

function whoOf(ctx: MockCtx, r: ExpiryRow) {
  if (r.employeeId === null) return biOf(r.holderName);
  const e = employeeById(ctx.c, r.employeeId);
  return { en: r.holderName, ar: e.fullNameAr ?? r.holderName };
}

export function expiriesOf(ctx: MockCtx, id: string): ExpiryView[] {
  requireRole(ctx, id, ["hr", "gm"]);
  return needsAction(expiryFeed(ctx.c)).map((r) => ({ id: r.id,
    who: whoOf(ctx, r), kind: biOf(r.display.kind),
    expiresOn: r.expiresOn, daysLeft: r.daysLeft,
    bucket: bucketOf(r) }));
}
