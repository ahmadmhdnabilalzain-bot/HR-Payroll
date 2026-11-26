import {
  ANNUAL_POLICY,
  DEMO_LABELS,
  type DemoLeaveRequest,
} from "@payroll/demo-data";
import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";

const KIND: Record<string, "annual" | "sick" | "unpaid"> = {
  "lt-annual": "annual", "lt-sick": "sick", "lt-unpaid": "unpaid" };

function policy(kind: "annual" | "sick" | "unpaid") {
  return { payrollKind: kind, accrual: ANNUAL_POLICY.accrual,
    joiningYearProRata: ANNUAL_POLICY.joiningYearProRata,
    dayCount: "working", halfDays: true,
    carryOverMaxDays: kind === "annual" ? 10 : null,
    carryOverExpiresMonths: kind === "annual" ? 3 : null,
    minNoticeDays: 0, maxConsecutiveDays: null, allowNegative: false };
}

/** Weekend, leave types and their policies (the demo-data policy). */
async function setup(ctx: SeedCtx, owner: string): Promise<void> {
  await ctx.api.call("updateTimeSettings", owner, ctx.company,
    { body: { restDays: ["sat", "sun"] } });
  for (const t of ctx.demo.leaveTypes) {
    const key = t.labelKey as keyof typeof DEMO_LABELS.en;
    const r = await ctx.api.call("createLeaveType", owner, ctx.company,
      { body: { name: DEMO_LABELS.en[key], nameAr: DEMO_LABELS.ar[key],
        paid: t.paid, annualDays: t.annualDays } });
    ctx.ids.set(t.id, r.id);
    await ctx.api.call("putLeavePolicy", owner, ctx.company,
      { params: { id: r.id }, body: policy(KIND[t.id]!) });
  }
}

async function request(ctx: SeedCtx, hr: string, owner: string,
  r: DemoLeaveRequest): Promise<void> {
  const made = await ctx.api.call("createLeaveRequest", hr, ctx.company,
    { body: { employeeId: idOf(ctx, r.employeeId),
      leaveTypeId: idOf(ctx, r.leaveTypeId), startDate: r.startDate,
      endDate: r.endDate, reason: DEMO_LABELS.en[r.reasonKey as
        keyof typeof DEMO_LABELS.en] } });
  ctx.ids.set(r.id, made.id);
  if (r.status !== "pending") {
    const id = r.status === "approved" ? "approveLeaveRequest"
      : "rejectLeaveRequest";
    await ctx.api.call(id, owner, ctx.company, { params: { id: made.id },
      body: {} });
  }
  count(ctx, `leave.${r.status}`);
}

export const leaveSetupStep: SeedStep = {
  name: "leave-setup", at: "2026-09-01T10:00:00.000Z",
  async run(ctx) {
    await setup(ctx, tokenOf(ctx, "owner"));
  },
};

/** The demo-data requests, entered by hr; owner decides. */
export const leaveRequestsStep: SeedStep = {
  name: "leave-requests", at: "2026-09-15T06:00:00.000Z",
  async run(ctx) {
    for (const r of ctx.demo.leaveRequests) {
      await request(ctx, tokenOf(ctx, "hr"), tokenOf(ctx, "owner"), r);
    }
  },
};
