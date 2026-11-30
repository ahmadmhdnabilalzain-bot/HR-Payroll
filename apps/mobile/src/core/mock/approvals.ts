import {
  AS_OF, approvalsInbox, directReportsOf, type ApprovalItem,
} from "@payroll/demo-data";
import { ApiError } from "../api";
import type { ApprovalView, AwayView, Decision } from "../views";
import { labelBi, nameBi } from "./bi";
import type { MockCtx } from "./ctx";
import { statusAfter } from "./leave";
import { roleOf } from "./people";

const isOpen = (ctx: MockCtx, a: ApprovalItem): boolean =>
  !ctx.state.decisions.has(a.subjectId);

function viewOf(ctx: MockCtx, a: ApprovalItem): ApprovalView {
  const subject = a.employeeId ?? a.makerEmployeeId;
  return { id: a.id, kind: a.kind, title: labelBi(a.titleKey),
    who: nameBi(ctx.c, subject), requestedOn: a.requestedOn,
    amountFils: a.amount === null ? null : String(a.amount),
    webPath: `approvals/${a.id}` };
}

/** Items waiting for this person to decide; decided ones are gone. */
export function approvalsOf(ctx: MockCtx, id: string): ApprovalView[] {
  roleOf(ctx, id);
  return approvalsInbox(ctx.c, id).filter((a) => isOpen(ctx, a))
    .map((a) => viewOf(ctx, a));
}

/** The checker decides; the maker never decides their own item. */
export function decideOf(ctx: MockCtx, id: string, itemId: string,
  d: Decision): void {
  roleOf(ctx, id);
  const item = ctx.c.approvals.find((a) => a.id === itemId);
  if (item === undefined || !isOpen(ctx, item)) {
    throw new ApiError("NOT_FOUND", itemId);
  }
  if (item.makerEmployeeId === id || item.checkerEmployeeId !== id) {
    throw new ApiError("NOT_ALLOWED", `${id} may not decide ${itemId}`);
  }
  ctx.state.decisions.set(item.subjectId, d);
}

/** Direct reports with approved leave covering the demo day. */
export function awayOf(ctx: MockCtx, id: string): AwayView[] {
  roleOf(ctx, id);
  const team = new Set(directReportsOf(ctx.c, id).map((p) =>
    p.employeeId));
  return ctx.c.leaveRequests.filter((r) => team.has(r.employeeId)
    && r.startDate <= AS_OF && r.endDate >= AS_OF
    && statusAfter(ctx, r.id, r.status) === "approved")
    .map((r) => ({ employeeId: r.employeeId,
      name: nameBi(ctx.c, r.employeeId), from: r.startDate,
      to: r.endDate, reason: labelBi(r.reasonKey) }));
}
