import { MONEY_MAX_FILS } from "@payroll/contract";
import { checkBill, fils } from "@payroll/engine";
import type { SubjectHandler } from "../approvals/subjects";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { stepUpOf } from "../auth/step-up";
import { ApiError } from "../http/errors";
import { asApi } from "../ledger/api-errors";
import { subjectEntity } from "../ledger/grant-holders";
import { companyKeyOf } from "../ledger/outbox";
import { loadPrincipal, type Principal } from "../ledger/principal";
import { loadBill, makersOf, decideBill, toDraft } from "./bills";
import { decideBatch, loadBatch } from "./batches";
import { decideBankChange, loadChange, loadSupplier } from "./suppliers";

async function principalOf(ctx: ReqCtx, entityId: string)
  : Promise<Principal> {
  return loadPrincipal(ctx.tx, { companyId: ctx.tenant!.companyId,
    entityId, userId: ctx.user!.id, ...stepUpOf(ctx),
    now: ctx.deps.now().toISOString() });
}

async function mayView(ctx: ReqCtx, entityId: string): Promise<boolean> {
  const p = await principalOf(ctx, entityId);
  return p.isOwner || p.grants.size > 0;
}

const stamp = (ctx: ReqCtx) => ({ at: ctx.deps.now().toISOString(),
  newId: ctx.deps.newId });

const entityName = async (tx: Db, companyId: string, id: string) => {
  const [e] = await tx.query<{ code: string }>(
    `SELECT code FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [companyId, id]);
  return e?.code ?? "";
};

const NO_FLAGS: string[] = [];

/**
 * A supplier bill on the spine. The approver (grant approve, never a
 * maker of the bill) signs off exactly the submitted content; booking
 * is the posting run, a separate step with its own rule version. The
 * summary shows the supplier and the gross total: bills cannot be
 * coded to a pay account, so nothing here is pay.
 */
export const billSubject: SubjectHandler = {
  type: "bill",
  async facts(tx, companyId, id) {
    const b = await loadBill(tx, companyId, id);
    const sup = await loadSupplier(tx, companyId, b.supplier_id);
    const over = b.gross_total > MONEY_MAX_FILS;
    const total = over ? fils(MONEY_MAX_FILS) : fils(b.gross_total);
    const flags = checkBill(toDraft(b, { name: sup.name,
      address: sup.address, trn: sup.trn })).findings
      .filter((f) => f.severity === "warning").map((f) => f.code);
    return { claimantEmployeeId: null, claimantUserId: null,
      claimantUserIds: [], makerUserIds: await makersOf(tx, companyId, id),
      lineManagerUserId: null, total, overLimit: over,
      summary: { employeeName: sup.name, title: b.kind === "bill"
        ? "Supplier bill" : "Supplier credit note",
      total: toMoney(total), flagCodes: [...new Set(flags)].slice(0, 6) } };
  },
  async canView(ctx, id) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "bill", id);
    return entity !== null && await mayView(ctx, entity);
  },
  async onClosed(ctx, id, outcome) {
    const c = ctx.tenant!.companyId;
    const entity = await subjectEntity(ctx.tx, c, "bill", id);
    if (entity === null) throw new ApiError("NOT_FOUND");
    try {
      await decideBill(ctx.tx, await companyKeyOf(ctx.tx, ctx.deps, c),
        await principalOf(ctx, entity), stamp(ctx), id, outcome);
    } catch (e) {
      throw asApi(e);
    }
  },
};

/** A payment proposal: signed off or declined, nothing is paid. */
export const paymentBatchSubject: SubjectHandler = {
  type: "payment-batch",
  async facts(tx, companyId, id) {
    const b = await loadBatch(tx, companyId, id);
    const over = b.total > MONEY_MAX_FILS;
    const total = over ? fils(MONEY_MAX_FILS) : fils(b.total);
    return { claimantEmployeeId: null, claimantUserId: null,
      claimantUserIds: [], makerUserIds: [b.proposed_by],
      lineManagerUserId: null, total, overLimit: over,
      summary: { employeeName: await entityName(tx, companyId,
        b.entity_id), title: "Payment proposal", total: toMoney(total),
      flagCodes: NO_FLAGS } };
  },
  async canView(ctx, id) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "payment-batch", id);
    return entity !== null && await mayView(ctx, entity);
  },
  async onClosed(ctx, id, outcome) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "payment-batch", id);
    if (entity === null) throw new ApiError("NOT_FOUND");
    try {
      await decideBatch(ctx.tx, await principalOf(ctx, entity),
        stamp(ctx), id, outcome === "approved");
    } catch (e) {
      throw asApi(e);
    }
  },
};

/** A change of a supplier's bank detail (step-up to decide). */
export const supplierChangeSubject: SubjectHandler = {
  type: "supplier-change",
  async facts(tx, companyId, id) {
    const r = await loadChange(tx, companyId, id);
    const [m] = await tx.query<{ requested_by: string }>(
      `SELECT requested_by FROM supplier_change_requests
       WHERE company_id = $1 AND id = $2`, [companyId, id]);
    const sup = await loadSupplier(tx, companyId, r.supplier_id);
    return { claimantEmployeeId: null, claimantUserId: null,
      claimantUserIds: [], makerUserIds: [m!.requested_by],
      lineManagerUserId: null, total: null, overLimit: false,
      summary: { employeeName: sup.name, title: "Bank detail change",
        total: null, flagCodes: NO_FLAGS } };
  },
  async canView(ctx, id) {
    const [r] = await ctx.tx.query<{ entity_id: string }>(
      `SELECT entity_id FROM supplier_change_requests
       WHERE company_id = $1 AND id = $2`, [ctx.tenant!.companyId, id]);
    return r !== undefined && await mayView(ctx, r.entity_id);
  },
  async onClosed(ctx, id, outcome) {
    const r = await loadChange(ctx.tx, ctx.tenant!.companyId, id);
    try {
      await decideBankChange(ctx.tx, await principalOf(ctx, r.entity_id),
        stamp(ctx), id, outcome === "approved");
    } catch (e) {
      throw asApi(e);
    }
  },
};

export const PAYABLES_SUBJECT_HANDLERS: readonly SubjectHandler[] = [
  billSubject, paymentBatchSubject, supplierChangeSubject];
