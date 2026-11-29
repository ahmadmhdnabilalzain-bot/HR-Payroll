import { MONEY_MAX_FILS } from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { SubjectHandler } from "../approvals/subjects";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import { stepUpOf } from "../auth/step-up";
import { ApiError } from "../http/errors";
import { subjectEntity } from "./grant-holders";
import { asApi } from "./api-errors";
import { decideDraft, touchesPay } from "./manual";
import {
  approvePeriodClose,
  declinePeriodClose,
  loadCloseRequest,
  periodKey,
} from "./period-close";
import { companyKeyOf } from "./outbox";
import { loadPrincipal, type Principal } from "./principal";
import type { ReqCtx } from "../http/context";

async function principalOf(ctx: ReqCtx, entityId: string)
  : Promise<Principal> {
  return loadPrincipal(ctx.tx, { companyId: ctx.tenant!.companyId,
    entityId, userId: ctx.user!.id, ...stepUpOf(ctx),
    now: ctx.deps.now().toISOString() });
}

/** May the caller see anything of this entity's books? */
async function mayView(ctx: ReqCtx, entityId: string): Promise<boolean> {
  const p = await principalOf(ctx, entityId);
  return p.isOwner || p.grants.size > 0;
}

const stamp = (ctx: ReqCtx) => ({ at: ctx.deps.now().toISOString(),
  newId: ctx.deps.newId });

const entityCode = async (tx: Db, companyId: string, id: string) => {
  const [e] = await tx.query<{ code: string }>(
    `SELECT code FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [companyId, id]);
  return e?.code ?? "";
};

/**
 * Manual journals on the approval spine. The approver (grant approve,
 * never the preparer) signs off exactly the stored content; the post is
 * a separate step with its own grant and a step-up session, so the
 * decision itself carries no step-up (registry: `mfaToDecide` false).
 * The steps are pinned by a test.
 */
export const journalSubject: SubjectHandler = {
  type: "journal",
  async facts(tx, companyId, id) {
    const [d] = await tx.query<{ entity_id: string; total_debit: bigint;
      prepared_by: string; entry: unknown }>(
      `SELECT entity_id, total_debit, prepared_by, entry
       FROM journal_drafts WHERE company_id = $1 AND id = $2`,
      [companyId, id]);
    if (d === undefined) throw new ApiError("NOT_FOUND");
    const over = d.total_debit > MONEY_MAX_FILS;
    const masked = over || await touchesPay(tx, companyId, d);
    const total = over ? fils(MONEY_MAX_FILS) : fils(d.total_debit);
    return { claimantEmployeeId: null, claimantUserId: null,
      claimantUserIds: [], makerUserIds: [d.prepared_by],
      lineManagerUserId: null, total, overLimit: over,
      summary: { employeeName: await entityCode(tx, companyId,
        d.entity_id), title: "Manual journal",
      total: masked ? null : toMoney(total), flagCodes: [] } };
  },
  async canView(ctx, id) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "journal", id);
    return entity !== null && await mayView(ctx, entity);
  },
  async onClosed(ctx, id, outcome) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "journal", id);
    if (entity === null) throw new ApiError("NOT_FOUND");
    try {
      await decideDraft(ctx.tx, await principalOf(ctx, entity),
        stamp(ctx), id, outcome === "approved");
    } catch (e) {
      throw asApi(e);
    }
  },
};

/**
 * A period close on the spine: the requester holds close-period; a
 * different holder approves in a step-up session (`mfaToDecide`), and
 * the move runs from that approval, under the head lock.
 */
export const periodCloseSubject: SubjectHandler = {
  type: "period-close",
  async facts(tx, companyId, id) {
    const r = await loadCloseRequest(tx, companyId, id);
    return { claimantEmployeeId: null, claimantUserId: null,
      claimantUserIds: [], makerUserIds: [r.requested_by],
      lineManagerUserId: null, total: null, overLimit: false,
      summary: { employeeName: await entityCode(tx, companyId,
        r.entity_id), title: `Close ${periodKey(r)} as ${r.target}`,
      total: null, flagCodes: [] } };
  },
  async canView(ctx, id) {
    const entity = await subjectEntity(ctx.tx, ctx.tenant!.companyId,
      "period-close", id);
    return entity !== null && await mayView(ctx, entity);
  },
  async onClosed(ctx, id, outcome) {
    const r = await loadCloseRequest(ctx.tx, ctx.tenant!.companyId, id);
    const p = await principalOf(ctx, r.entity_id);
    try {
      if (outcome === "approved") {
        await approvePeriodClose(ctx.tx, p, stamp(ctx), id,
          await companyKeyOf(ctx.tx, ctx.deps, ctx.tenant!.companyId));
      } else {
        await declinePeriodClose(ctx.tx, p, stamp(ctx), id);
      }
    } catch (e) {
      throw asApi(e);
    }
  },
};

export const FINANCE_SUBJECT_HANDLERS: readonly SubjectHandler[] = [
  journalSubject, periodCloseSubject];
