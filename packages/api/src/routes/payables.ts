import type {
  BankChangeCreate,
  BillCreate,
  BillFromReading,
  BillFromXml,
  BillSubmit,
  BillUpdate,
  PaymentBatchCreate,
  SupplierCreate,
  VerificationCreate,
} from "@payroll/contract";
import type { z } from "zod";
import { openRequest } from "../approvals/requests";
import type { SubjectHandlers } from "../approvals/subjects";
import type { Db } from "../db/db";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import { companyKeyOf } from "../ledger/outbox";
import { assertGrant } from "../ledger/principal";
import { batchView, listBatchRows, loadBatch, proposeBatch }
  from "../payables/batches";
import {
  billView,
  createBill,
  listBillRows,
  loadBill,
  submitBill,
  updateBill,
} from "../payables/bills";
import { billFromReading, billFromXml } from "../payables/intake";
import { registerPayablesGapRoutes } from "./payables-gaps";
import {
  assertReader,
  co,
  entityOfRow,
  principalOn,
  stampOf,
} from "../payables/support";
import {
  createSupplier,
  latestVerifications,
  loadSupplier,
  recordVerification,
  bankHint,
  requestBankChange,
  type SupplierRow,
} from "../payables/suppliers";

type Q = { entityId: string };
type Id = { id: string };

async function supplierOut(ctx: ReqCtx, rows: readonly SupplierRow[]) {
  const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
  const ver = await latestVerifications(ctx.tx, co(ctx),
    rows.map((r) => r.id));
  return rows.map((r) => {
    const v = ver.get(r.id);
    return { id: r.id, entityId: r.entity_id, name: r.name,
      nameAr: r.name_ar, kind: r.kind, trn: r.trn, country: r.country,
      licenceNo: r.licence_no, licenceAuthority: r.licence_authority,
      address: r.address, bankKind: r.bank_kind,
      bankHint: bankHint(key, co(ctx), r), bankVersion: r.bank_version,
      active: r.active, verification: { state: v?.outcome ??
        "never-checked", method: v?.method ?? null,
      checkedAt: v?.checked_at ?? null } };
  });
}

async function supplierRows(tx: Db, companyId: string, entityId: string)
  : Promise<SupplierRow[]> {
  return tx.query<SupplierRow>(
    `SELECT id, entity_id, name, name_ar, kind, trn, country, licence_no,
       licence_authority, address, bank_kind, bank_enc, bank_version,
       active FROM suppliers WHERE company_id = $1 AND entity_id = $2
     ORDER BY name, id LIMIT 500`, [companyId, entityId]);
}

/** The bill the caller may read, by id (404 across companies). */
async function readableBill(ctx: ReqCtx, id: string) {
  const entity = await entityOfRow(ctx.tx, co(ctx), "bills", id);
  const p = await principalOn(ctx, entity);
  assertReader(p);
  return { p, row: await loadBill(ctx.tx, co(ctx), id) };
}

/** Payables routes (slice B): suppliers, bills, payment proposals. */
export function registerPayablesRoutes(app: App, deps: AppDeps,
  handlers: SubjectHandlers): void {
  register(app, deps, "listSuppliers", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalOn(ctx, ctx.query.entityId);
      assertReader(p);
      return { items: await supplierOut(ctx, await supplierRows(ctx.tx,
        co(ctx), p.entityId)) };
    }));
  register(app, deps, "createSupplier", (ctx: ReqCtx<z.infer<
    typeof SupplierCreate>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    const id = await createSupplier(ctx.tx, p, stampOf(ctx), ctx.body);
    return (await supplierOut(ctx, [await loadSupplier(ctx.tx, co(ctx),
      id)]))[0]!;
  }));
  register(app, deps, "requestSupplierBankChange", (ctx: ReqCtx<z.infer<
    typeof BankChangeCreate>, unknown, Id>) => guarded(async () => {
    const entity = await entityOfRow(ctx.tx, co(ctx), "suppliers",
      ctx.params.id);
    const p = await principalOn(ctx, entity);
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    const id = await requestBankChange(ctx.tx, key, p, stampOf(ctx),
      ctx.params.id, ctx.body.bank, ctx.body.reason);
    const a = await openRequest(ctx, handlers, "supplier-change", id,
      ctx.user!.id);
    return { id, supplierId: ctx.params.id, status: "requested" as const,
      approvalId: a.id };
  }));
  register(app, deps, "recordSupplierVerification", (ctx: ReqCtx<z.infer<
    typeof VerificationCreate>, unknown, Id>) => guarded(async () => {
    const entity = await entityOfRow(ctx.tx, co(ctx), "suppliers",
      ctx.params.id);
    const p = await principalOn(ctx, entity);
    const id = await recordVerification(ctx.tx, p, stampOf(ctx),
      ctx.params.id, ctx.body);
    return { id, outcome: ctx.body.outcome, method: ctx.body.method,
      checkedAt: stampOf(ctx).at };
  }));

  register(app, deps, "listBills", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalOn(ctx, ctx.query.entityId);
      assertReader(p);
      const rows = await listBillRows(ctx.tx, co(ctx), p.entityId);
      const items = [];
      for (const r of rows) items.push(await billView(ctx.tx, p, r));
      return { items };
    }));
  register(app, deps, "getBill", (ctx: ReqCtx<unknown, unknown, Id>) =>
    guarded(async () => {
      const { p, row } = await readableBill(ctx, ctx.params.id);
      return billView(ctx.tx, p, row);
    }));
  register(app, deps, "createBill", (ctx: ReqCtx<z.infer<
    typeof BillCreate>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    const { entityId: _e, ...content } = ctx.body;
    const id = await createBill(ctx.tx, p, stampOf(ctx), content,
      { source: "manual", readId: null, fileId: null, fileSha256: null });
    return billView(ctx.tx, p, await loadBill(ctx.tx, co(ctx), id));
  }));
  register(app, deps, "createBillFromReading", (ctx: ReqCtx<z.infer<
    typeof BillFromReading>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    const id = await billFromReading(ctx.tx, key, p, stampOf(ctx),
      ctx.body.supplierId, ctx.body.reading);
    return billView(ctx.tx, p, await loadBill(ctx.tx, co(ctx), id));
  }));
  register(app, deps, "createBillFromXml", (ctx: ReqCtx<z.infer<
    typeof BillFromXml>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    const key = await companyKeyOf(ctx.tx, ctx.deps, co(ctx));
    const id = await billFromXml(ctx.tx, key, p, stampOf(ctx),
      ctx.body.supplierId, ctx.body.xml);
    return billView(ctx.tx, p, await loadBill(ctx.tx, co(ctx), id));
  }));
  register(app, deps, "updateBill", (ctx: ReqCtx<z.infer<
    typeof BillUpdate>, unknown, Id>) => guarded(async () => {
    const entity = await entityOfRow(ctx.tx, co(ctx), "bills",
      ctx.params.id);
    const p = await principalOn(ctx, entity);
    await updateBill(ctx.tx, p, stampOf(ctx), ctx.params.id, ctx.body);
    return billView(ctx.tx, p, await loadBill(ctx.tx, co(ctx),
      ctx.params.id));
  }));
  register(app, deps, "submitBill", (ctx: ReqCtx<z.infer<typeof BillSubmit>,
    unknown, Id>) => guarded(async () => {
    const entity = await entityOfRow(ctx.tx, co(ctx), "bills",
      ctx.params.id);
    const p = await principalOn(ctx, entity);
    await submitBill(ctx.tx, p, stampOf(ctx), ctx.params.id,
      ctx.body.overrideReason ?? null);
    await openRequest(ctx, handlers, "bill", ctx.params.id, ctx.user!.id);
    return billView(ctx.tx, p, await loadBill(ctx.tx, co(ctx),
      ctx.params.id));
  }));

  register(app, deps, "listPaymentBatches", (ctx: ReqCtx<unknown, Q>) =>
    guarded(async () => {
      const p = await principalOn(ctx, ctx.query.entityId);
      assertReader(p);
      const items = [];
      for (const r of await listBatchRows(ctx.tx, co(ctx), p.entityId)) {
        items.push(await batchView(ctx.tx, co(ctx), r));
      }
      return { items };
    }));
  register(app, deps, "proposePaymentBatch", (ctx: ReqCtx<z.infer<
    typeof PaymentBatchCreate>>) => guarded(async () => {
    const p = await principalOn(ctx, ctx.body.entityId);
    assertGrant(p, "prepare");
    const id = await proposeBatch(ctx.tx, p, stampOf(ctx),
      ctx.body.billIds);
    await openRequest(ctx, handlers, "payment-batch", id, ctx.user!.id);
    return batchView(ctx.tx, co(ctx), await loadBatch(ctx.tx, co(ctx),
      id));
  }));
  registerPayablesGapRoutes(app, deps);
}
