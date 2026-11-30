import type {
  EinvoiceReadinessSet,
  FieldReviewSet,
  ThresholdSettingsSet,
} from "@payroll/contract";
import type { z } from "zod";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import { AGEING_BASIS, payablesAgeing } from "../payables/ageing";
import { loadBill } from "../payables/bills";
import { loadReadiness, saveReadiness }
  from "../payables/einvoice-readiness";
import { listReviews, reviewField } from "../payables/reviews";
import {
  assertReader,
  co,
  entityOfRow,
  principalOn,
  stampOf,
} from "../payables/support";
import {
  loadThresholds,
  saveThresholds,
  supplierThresholdTest,
} from "../payables/thresholds";

type Q = { entityId: string };
type Dated = { entityId: string; asOf: string };
type Id = { id: string };

const today = (ctx: ReqCtx) => ctx.deps.now().toISOString().slice(0, 10);

/** The bill's entity and the caller on it (404 across companies). */
async function onBill(ctx: ReqCtx, id: string) {
  const entity = await entityOfRow(ctx.tx, co(ctx), "bills", id);
  return principalOn(ctx, entity);
}

/**
 * Payables gaps: ageing, the supplier threshold test and its settings,
 * per-field review marks, and the e-invoicing readiness switch. Any
 * finance grant reads; writes need `prepare` (review marks) or
 * `manage-rules` (the company's figures and the switch).
 */
export function registerPayablesGapRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getPayablesAgeing", (ctx: ReqCtx<unknown, Dated>) =>
    guarded(async () => {
      const p = await principalOn(ctx, ctx.query.entityId);
      assertReader(p);
      const a = await payablesAgeing(ctx.tx, co(ctx), p.entityId,
        ctx.query.asOf);
      return { entityId: p.entityId, asOf: ctx.query.asOf,
        currency: "AED" as const, basis: AGEING_BASIS, ...a };
    }));

  register(app, deps, "getSupplierThresholdSettings", (ctx: ReqCtx<unknown,
    Q>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.query.entityId);
    assertReader(p);
    return loadThresholds(ctx.tx, co(ctx), p.entityId);
  }));
  register(app, deps, "putSupplierThresholdSettings", (ctx: ReqCtx<z.infer<
    typeof ThresholdSettingsSet>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    await saveThresholds(ctx.tx, p, stampOf(ctx), ctx.body);
    return loadThresholds(ctx.tx, co(ctx), p.entityId);
  }));
  register(app, deps, "getSupplierThresholdTest", (ctx: ReqCtx<unknown,
    Dated>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.query.entityId);
    assertReader(p);
    const t = await supplierThresholdTest(ctx.tx, co(ctx), p.entityId,
      ctx.query.asOf);
    return { entityId: p.entityId, asOf: ctx.query.asOf, ...t };
  }));

  register(app, deps, "listBillFieldReviews", (ctx: ReqCtx<unknown,
    unknown, Id>) => guarded(async () => {
    const p = await onBill(ctx, ctx.params.id);
    assertReader(p);
    const bill = await loadBill(ctx.tx, co(ctx), ctx.params.id);
    return listReviews(ctx.tx, co(ctx), bill.id, bill.read_id);
  }));
  register(app, deps, "putBillFieldReview", (ctx: ReqCtx<z.infer<
    typeof FieldReviewSet>, unknown, Id>) => guarded(async () => {
    const p = await onBill(ctx, ctx.params.id);
    await reviewField(ctx.tx, p, stampOf(ctx), ctx.params.id, ctx.body);
    const bill = await loadBill(ctx.tx, co(ctx), ctx.params.id);
    return listReviews(ctx.tx, co(ctx), bill.id, bill.read_id);
  }));

  register(app, deps, "getEinvoiceReadiness", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalOn(ctx, ctx.query.entityId);
      assertReader(p);
      return loadReadiness(ctx.tx, co(ctx), p.entityId, today(ctx));
    }));
  register(app, deps, "putEinvoiceReadiness", (ctx: ReqCtx<z.infer<
    typeof EinvoiceReadinessSet>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    await saveReadiness(ctx.tx, p, stampOf(ctx), ctx.body);
    return loadReadiness(ctx.tx, co(ctx), p.entityId, today(ctx));
  }));
}
