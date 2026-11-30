import type {
  ChainStep,
  OtherPayChain,
  OtherPayChainInput,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { ApiError } from "../http/errors";
import type { ReqCtx } from "../http/context";
import { grantHoldersFor } from "../ledger/grants";
import { payrollEntity } from "../ledger/payroll-events";
import { chainView } from "./store";

/**
 * The Other payments' own chain setting (LEDGER 24ba): versioned and
 * insert-only like the pay run's, but a separate record, so a company
 * can sign a bonus differently from a payroll. The same two rules: a
 * different person at each step, and a recent MFA code on the last.
 */
export const getOtherPayChain = (ctx: ReqCtx): Promise<OtherPayChain> =>
  chainView(ctx.tx, ctx.tenant!.companyId);

const refuse = (message: string, field: string): ApiError =>
  new ApiError("VALIDATION_FAILED", message, { field });

/** A finance step needs the `approve` grant held now on the one entity. */
export async function financeReachable(ctx: ReqCtx, companyId: string)
  : Promise<void> {
  const entity = await payrollEntity(ctx.tx, companyId);
  if (entity === null) {
    throw refuse("a finance step needs exactly one active ledger entity",
      "steps");
  }
  const holders = await grantHoldersFor(entity,
    () => ctx.deps.now().toISOString())(ctx.tx, companyId, "approve");
  if (holders.length === 0) {
    throw refuse("a finance step needs a current holder of the approve " +
      "grant", "steps");
  }
}

export async function putOtherPayChain(ctx: ReqCtx<OtherPayChainInput>)
  : Promise<OtherPayChain> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const steps = body.steps;
  if (steps[0]!.who !== "hr") {
    throw refuse("the first step is HR, who prepares the payment", "steps");
  }
  if (!steps[steps.length - 1]!.mfaStepUp) {
    throw refuse("the last step needs a recent MFA code", "steps");
  }
  if (steps.some((s) => s.who === "finance")) await financeReachable(ctx, c);
  const before = await chainView(tx, c);
  const version = before.version + 1;
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO other_payment_chain_versions (company_id, version, steps,
       set_by, set_at) VALUES ($1, $2, $3::jsonb, $4, $5)`,
    [c, version, JSON.stringify(steps), ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "other-payment-chain.updated",
    entityType: "other-payment-chain", entityId: c,
    data: { version, chainWho: steps.map((s: ChainStep) => s.who),
      notAPayroll: true } });
  return chainView(tx, c);
}

/** Whether this caller may take the step, by the step's own rule. */
export async function mayCarry(ctx: ReqCtx, who: ChainStep["who"])
  : Promise<boolean> {
  const role = ctx.tenant!.role;
  if (who === "owner") return role === "owner";
  if (role !== "owner" && role !== "hr") return false;
  if (who === "hr") return true;
  const c = ctx.tenant!.companyId;
  const entity = await payrollEntity(ctx.tx, c);
  if (entity === null) return false;
  const holders = await grantHoldersFor(entity,
    () => ctx.deps.now().toISOString())(ctx.tx, c, "approve");
  return holders.includes(ctx.user!.id);
}
