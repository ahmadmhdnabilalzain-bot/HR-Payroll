import {
  DEMO_PERIOD,
  NEXT_PERIOD,
  type DemoEmployee,
  type DemoPayslip,
} from "@payroll/demo-data";
import { count, idOf, tokenOf, type SeedCtx, type SeedStep } from "../context";
import { componentsOf, money } from "../money";

const ONE_OFF: Record<string, { label: string; sifBucket: string }> = {
  overtime: { label: "Overtime (engine)", sifBucket: "overtime" },
  "back-pay": { label: "Back pay for September (engine)",
    sifBucket: "otherAllowances" },
};

function partial(e: DemoEmployee, s: DemoPayslip): boolean {
  return s.payslip.unpaidDays > 0 || e.leavingDate !== null ||
    s.payslip.payStart > s.payslip.payStart.slice(0, 8) + "01";
}

/** A component's amount on the engine payslip (prorated if partial). */
function engineAmount(s: DemoPayslip, code: string): bigint {
  const id = code === "basic" ? "earn.basic" : `earn.allowance#${code}`;
  const line = s.payslip.earnings.find((l) => l.traceId === id);
  return line?.amount ?? 0n;
}

/**
 * The API prices entered amounts only (no proration, overtime or
 * deductions; see NOT_COMPUTED_PAY), so the engine's numbers are
 * entered: overrides for a partial month, one-offs for overtime and
 * back pay, and the leaver's settlement inputs.
 */
export function entryFor(ctx: SeedCtx, e: DemoEmployee, s: DemoPayslip) {
  const own = new Set(e.allowances.map((a) => a.code));
  const over = partial(e, s) ? componentsOf(e).map((c) => ({
    code: c.code, amount: money(engineAmount(s, c.code)) })) : [];
  const overtime = s.payslip.earnings.filter((l) => l.kind === "overtime")
    .reduce((n, l) => n + l.amount, 0n);
  const extra = s.payslip.earnings.filter((l) =>
    l.traceId.startsWith("earn.allowance#") &&
    !own.has(l.traceId.slice(15)));
  const oneOffs = [
    ...(overtime > 0n ? [{ code: "overtime", amount: money(overtime),
      ...ONE_OFF.overtime! }] : []),
    ...extra.map((l) => ({ code: l.traceId.slice(15),
      amount: money(l.amount), ...ONE_OFF[l.traceId.slice(15)]! }))];
  const settle = ctx.demo.payRun.settlements.find((x) =>
    x.employeeId === e.id);
  return { employeeId: idOf(ctx, e.id),
    ...(over.length > 0 ? { componentOverrides: over } : {}),
    ...(oneOffs.length > 0 ? { oneOffs } : {}),
    ...(settle === undefined ? {} : { unusedLeaveDays:
      settle.unusedLeaveDays, serviceUnpaidLeaveDays: 0 }) };
}

function entries(ctx: SeedCtx) {
  const byId = new Map(ctx.demo.employees.map((e) => [e.id, e]));
  return ctx.demo.payRun.payslips.map((s) =>
    entryFor(ctx, byId.get(s.employeeId)!, s))
    .filter((x) => Object.keys(x).length > 1);
}

/** The raise for the back-pay case, entered late (in October). */
export const raiseStep: SeedStep = {
  name: "salary-raise", at: "2026-10-05T06:00:00.000Z",
  async run(ctx) {
    for (const e of ctx.demo.employees.filter((x) =>
      x.cases.includes("back-pay"))) {
      await ctx.api.call("putEmployeeSalary", tokenOf(ctx, "owner"),
        ctx.company, { params: { id: idOf(ctx, e.id) },
          body: { components: componentsOf(e) } });
    }
  },
};

/** October: hr creates, the second owner approves, hr writes the SIF. */
export const payrollStep: SeedStep = {
  name: "payroll-october", at: "2026-10-28T05:00:00.000Z",
  async run(ctx) {
    const hr = tokenOf(ctx, "hr");
    const run = await ctx.api.call("createPayRun", hr, ctx.company, {
      body: { period: { ...DEMO_PERIOD }, entries: entries(ctx) },
      headers: { "idempotency-key": "demo-run-2026-10" } });
    await ctx.api.call("approvePayRun", tokenOf(ctx, "approver"),
      ctx.company, { params: { id: run.id } });
    const sif = await ctx.api.call("generateSif", hr, ctx.company,
      { params: { id: run.id } });
    ctx.ids.set(ctx.demo.payRun.id, run.id);
    ctx.ids.set("sif-2026-10", sif.id);
    count(ctx, "payRuns.approved");
  },
};

/** November stays a draft for the approver's inbox. */
export const draftRunStep: SeedStep = {
  name: "payroll-november-draft", at: "2026-11-02T05:00:00.000Z",
  async run(ctx) {
    const run = await ctx.api.call("createPayRun", tokenOf(ctx, "hr"),
      ctx.company, { body: { period: { ...NEXT_PERIOD }, entries: [] },
        headers: { "idempotency-key": "demo-run-2026-11" } });
    ctx.ids.set("run-2026-11", run.id);
    count(ctx, "payRuns.draft");
  },
};
