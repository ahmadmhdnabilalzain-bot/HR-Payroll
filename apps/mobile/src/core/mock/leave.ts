import { addDays, daysBetween } from "@payroll/engine";
import {
  AS_OF, isWorkingDay, type DemoLeaveRequest,
} from "@payroll/demo-data";
import { ApiError } from "../api";
import type {
  LeaveBalanceView, LeaveRequestInput, MyRequestView, RequestStatus,
} from "../views";
import { biOf, labelBi } from "./bi";
import type { ExtraLeave, MockCtx } from "./ctx";
import { roleOf } from "./people";

const extrasOf = (ctx: MockCtx, id: string): ExtraLeave[] =>
  ctx.state.extraLeave.get(id) ?? [];

/** A record's status after any decision made in this mock. */
export function statusAfter(ctx: MockCtx, id: string,
  base: RequestStatus): RequestStatus {
  const d = ctx.state.decisions.get(id);
  if (d === undefined) return base;
  return d === "approve" ? "approved" : "rejected";
}

function typeLabel(ctx: MockCtx, typeId: string) {
  const t = ctx.c.leaveTypes.find((x) => x.id === typeId);
  if (t === undefined) throw new ApiError("NOT_FOUND", typeId);
  return labelBi(t.labelKey);
}

export function balancesOf(ctx: MockCtx, id: string): LeaveBalanceView[] {
  roleOf(ctx, id);
  const extra = extrasOf(ctx, id);
  return ctx.c.leaveBalances.filter((b) => b.employeeId === id)
    .map((b) => {
      const added = extra.filter((x) => x.typeId === b.leaveTypeId)
        .reduce((n, x) => n + x.days, 0);
      return { typeId: b.leaveTypeId,
        label: typeLabel(ctx, b.leaveTypeId),
        availableDays: b.availableDays - added,
        pendingDays: b.pendingHalves / 2 + added,
        takenDays: b.takenHalves / 2 };
    });
}

function workingDaysIn(start: string, end: string): number {
  const n = daysBetween(start, end) + 1;
  let days = 0;
  for (let i = 0; i < n; i += 1) {
    if (isWorkingDay(addDays(start, i))) days += 1;
  }
  return days;
}

function validate(ctx: MockCtx, id: string, input: LeaveRequestInput)
  : number {
  const label = typeLabel(ctx, input.typeId);
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(input.startDate) || !iso.test(input.endDate)
    || input.endDate < input.startDate) {
    throw new ApiError("INVALID",
      `${input.startDate} to ${input.endDate}`);
  }
  const days = workingDaysIn(input.startDate, input.endDate);
  const bal = balancesOf(ctx, id).find((b) => b.typeId === input.typeId);
  if (days === 0 || (bal !== undefined && days > bal.availableDays)) {
    throw new ApiError("INVALID", `${days} days of ${label.en}`);
  }
  return days;
}

export function requestLeaveOf(ctx: MockCtx, id: string,
  input: LeaveRequestInput): MyRequestView {
  roleOf(ctx, id);
  const days = validate(ctx, id, input);
  const list = extrasOf(ctx, id);
  const view: MyRequestView = { id: `mr-${id}-${list.length + 1}`,
    kind: "leave", title: typeLabel(ctx, input.typeId),
    detail: biOf(`${input.startDate} to ${input.endDate}`),
    date: AS_OF, status: "pending" };
  ctx.state.extraLeave.set(id,
    [...list, { view, typeId: input.typeId, days }]);
  return { ...view };
}

function leaveView(ctx: MockCtx, r: DemoLeaveRequest): MyRequestView {
  return { id: r.id, kind: "leave", title: typeLabel(ctx, r.leaveTypeId),
    detail: biOf(`${r.startDate} to ${r.endDate}`), date: r.startDate,
    status: statusAfter(ctx, r.id, r.status) };
}

export function requestsOf(ctx: MockCtx, id: string): MyRequestView[] {
  roleOf(ctx, id);
  const own = ctx.c.leaveRequests.filter((r) => r.employeeId === id)
    .map((r) => leaveView(ctx, r));
  const claims = ctx.c.expenses.filter((x) => x.employeeId === id)
    .map((x): MyRequestView => ({ id: x.id, kind: "expense",
      title: labelBi(x.titleKey), detail: biOf("Expense claim"),
      date: x.date, status: statusAfter(ctx, x.id, x.status) }));
  const made = extrasOf(ctx, id).map((x) => ({ ...x.view }));
  return [...own, ...claims, ...made];
}
