import type {
  AccrualMethodSet,
  ExpenseScheduleCreate,
  ExpenseScheduleDecision,
  MonthEndPrepare,
  MonthEndQuery,
  MonthEndSignOff,
} from "@payroll/contract";
import { EngineError, parseLedgerMoney } from "@payroll/engine";
import type { z } from "zod";
import { CodedError } from "../coded-error";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import {
  currentMethod,
  provisionRollForward,
  provisionTieOut,
  setAccrualMethod,
} from "../ledger/accrual-store";
import { guarded } from "../ledger/api-errors";
import {
  bookMonthEnd,
  declineMonthEnd,
  dryRunMonthEnd,
  prepareMonthEnd,
  signOffMonthEnd,
} from "../ledger/month-end";
import type { MonthEndInput } from "../ledger/month-end-plan";
import {
  annualLeaveType,
  assertMonthEndEntity,
  listRunRows,
  listScheduleRows,
  loadRunRow,
  loadScheduleRow,
  periodOf,
  runView,
  scheduleView,
  signedWire,
} from "../ledger/month-end-read";
import { loadMonthEndInput } from "../ledger/month-end-source";
import { companyKeyOf } from "../ledger/outbox";
import type { Principal } from "../ledger/principal";
import { assertReader, principalFor } from "../ledger/route-access";
import { decideSchedule, prepareSchedule } from "../ledger/schedules";

type Q = { entityId: string };
type Id = { id: string };
const co = (ctx: ReqCtx) => ctx.tenant!.companyId;
const stamp = (ctx: ReqCtx) => ({ at: ctx.deps.now().toISOString(),
  newId: ctx.deps.newId });

/** The month end's input: read by the server, never sent by a client. */
async function inputFor(ctx: ReqCtx, p: Principal, period: string,
  supplied: string | undefined | null): Promise<MonthEndInput> {
  await assertMonthEndEntity(ctx.tx, p);
  return loadMonthEndInput(ctx.tx, ctx.deps, co(ctx), period, {
    annualLeaveTypeId: await annualLeaveType(ctx.tx, co(ctx)),
    suppliedGratuity: supplied === undefined || supplied === null ? null
      : parseLedgerMoney(supplied) });
}

/** A run by id: the caller must hold a grant on its entity. */
async function runOf(ctx: ReqCtx, id: string) {
  const row = await loadRunRow(ctx.tx, co(ctx), id);
  const p = await principalFor(ctx, row.entity_id);
  return { p, row };
}

/** Slice E routes: the month end, provision reports, schedules. */
export function registerMonthEndRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getAccrualMethod", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      return { entityId: p.entityId,
        method: await currentMethod(ctx.tx, co(ctx), p.entityId) };
    }));
  register(app, deps, "setAccrualMethod", (ctx: ReqCtx<z.infer<
    typeof AccrualMethodSet>>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    await setAccrualMethod(ctx.tx, p, stamp(ctx), ctx.body.method);
    return { entityId: p.entityId, method: ctx.body.method };
  }));

  register(app, deps, "dryRunMonthEnd", (ctx: ReqCtx<unknown, z.infer<
    typeof MonthEndQuery>>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    return dryRunMonthEnd(ctx.tx, key, p, stamp(ctx), await inputFor(ctx,
      p, ctx.query.period, ctx.query.suppliedGratuity));
  }));
  register(app, deps, "prepareMonthEnd", (ctx: ReqCtx<z.infer<
    typeof MonthEndPrepare>>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    return prepareMonthEnd(ctx.tx, key, p, stamp(ctx), await inputFor(ctx,
      p, ctx.body.period, ctx.body.suppliedGratuity));
  }));
  register(app, deps, "listMonthEnds", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      return { items: (await listRunRows(ctx.tx, co(ctx), p.entityId))
        .map((r) => runView(r, p)) };
    }));
  register(app, deps, "getMonthEnd", (ctx: ReqCtx<unknown, unknown, Id>) =>
    guarded(async () => {
      const { p, row } = await runOf(ctx, ctx.params.id);
      assertReader(p);
      return runView(row, p);
    }));
  register(app, deps, "signOffMonthEnd", (ctx: ReqCtx<z.infer<
    typeof MonthEndSignOff>, unknown, Id>) => guarded(async () => {
    const { p, row } = await runOf(ctx, ctx.params.id);
    await signOffMonthEnd(ctx.tx, p, stamp(ctx), row.id,
      ctx.body.planHash);
    return runView(await loadRunRow(ctx.tx, co(ctx), row.id), p);
  }));
  register(app, deps, "declineMonthEnd", (ctx: ReqCtx<unknown, unknown,
    Id>) => guarded(async () => {
    const { p, row } = await runOf(ctx, ctx.params.id);
    await declineMonthEnd(ctx.tx, p, stamp(ctx), row.id);
    return runView(await loadRunRow(ctx.tx, co(ctx), row.id), p);
  }));
  register(app, deps, "bookMonthEnd", (ctx: ReqCtx<unknown, unknown, Id>) =>
    guarded(async () => {
      const { p, row } = await runOf(ctx, ctx.params.id);
      const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
      const supplied = row.supplied_gratuity === null ? null
        : signedWire(BigInt(row.supplied_gratuity));
      const booked = await bookMonthEnd(ctx.tx, key, p, stamp(ctx), row.id,
        await inputFor(ctx, p, periodOf(row), supplied));
      return { id: booked.id, status: "booked" as const,
        reversed: booked.reversed, posted: booked.posted };
    }));

  register(app, deps, "getProvisionTieOut", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      if (!p.grants.has("view-pay-cost")) {
        return { entityId: p.entityId, masked: true, rows: [] };
      }
      const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
      const rows = await provisionTieOut(ctx.tx, key, co(ctx), p.entityId);
      return { entityId: p.entityId, masked: false,
        rows: rows.map((r) => ({ account: r.account,
          ledger: signedWire(r.ledger), books: signedWire(r.books),
          difference: signedWire(r.difference) })) };
    }));
  register(app, deps, "getProvisionRollForward", (ctx: ReqCtx<unknown,
    Q>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.query.entityId);
    assertReader(p);
    if (!p.grants.has("view-pay-cost")) {
      return { entityId: p.entityId, masked: true, rows: [] };
    }
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    const w = (r: { opening: bigint; charge: bigint; paid: bigint;
      adjustment: bigint; closing: bigint }) => ({
      opening: signedWire(r.opening), charge: signedWire(r.charge),
      paid: signedWire(r.paid), adjustment: signedWire(r.adjustment),
      closing: signedWire(r.closing) });
    const rows = await provisionRollForward(ctx.tx, key, co(ctx),
      p.entityId);
    return { entityId: p.entityId, masked: false, rows: rows.map((r) => ({
      period: r.period, gratuity: w(r.gratuity), leave: w(r.leave) })) };
  }));

  register(app, deps, "listExpenseSchedules", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalFor(ctx, ctx.query.entityId);
      assertReader(p);
      return { items: (await listScheduleRows(ctx.tx, co(ctx), p.entityId))
        .map(scheduleView) };
    }));
  register(app, deps, "prepareExpenseSchedule", (ctx: ReqCtx<z.infer<
    typeof ExpenseScheduleCreate>>) => guarded(async () => {
    const p = await principalFor(ctx, ctx.body.entityId);
    const b = ctx.body;
    let id: string;
    try {
      id = await prepareSchedule(ctx.tx, p, stamp(ctx), { kind: b.kind,
        klass: b.klass, amount: parseLedgerMoney(b.amount),
        startPeriod: b.startPeriod, months: b.months,
        description: b.description });
    } catch (e) {
      if (e instanceof EngineError && e.code === "INVALID_SCHEDULE") {
        throw new CodedError("SCHEDULE_SHAPE", e.message);
      }
      throw e;
    }
    return scheduleView(await loadScheduleRow(ctx.tx, co(ctx), id));
  }));
  register(app, deps, "decideExpenseSchedule", (ctx: ReqCtx<z.infer<
    typeof ExpenseScheduleDecision>, unknown, Id>) => guarded(async () => {
    const row = await loadScheduleRow(ctx.tx, co(ctx), ctx.params.id);
    const p = await principalFor(ctx, row.entity_id);
    await decideSchedule(ctx.tx, p, stamp(ctx), row.id,
      ctx.body.decision);
    return scheduleView(await loadScheduleRow(ctx.tx, co(ctx), row.id));
  }));
}
