import type {
  ChainStep,
  PayRun,
  PayRunChain,
  PayRunChainInput,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { checkRecentMfa } from "../auth/guard";
import { ApiError } from "../http/errors";
import type { ReqCtx } from "../http/context";
import { grantHoldersFor } from "../ledger/grants";
import { payrollEntity } from "../ledger/payroll-events";
import { chainView as view } from "./chain-store";
import {
  auditOneOffsSeen,
  finalisePayRun,
  loadRun,
  refuseStoredStops,
  toPayRunIn,
} from "./pay-runs";

/**
 * The pay run's sign-off chain (LEDGER 24bg, spec section 10). The
 * company's chain is versioned and insert-only; a run copies the chain
 * it started under; each step is signed by a person who signed no
 * earlier step (a database unique key and trigger as well as the
 * checks here); the last signature approves the run, in the same
 * transaction as the finance posting. A company with no chain keeps
 * the two-step approve route.
 */
export const getPayRunChain = (ctx: ReqCtx): Promise<PayRunChain> =>
  view(ctx.tx, ctx.tenant!.companyId);

export const refuse = (message: string, field: string): ApiError =>
  new ApiError("VALIDATION_FAILED", message, { field });

/**
 * A finance step names the finance `approve` grant, held on the one
 * ledger entity that pays; without that entity or a current holder the
 * step could never be signed, so it is refused here, not left to stall
 * a run.
 */
export async function assertFinanceReachable(ctx: ReqCtx, companyId: string)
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

export async function putPayRunChain(ctx: ReqCtx<PayRunChainInput>)
  : Promise<PayRunChain> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const steps = body.steps;
  if (steps[0]!.who !== "hr") {
    throw refuse("the first step is HR, who prepares the run", "steps");
  }
  if (!steps[steps.length - 1]!.mfaStepUp) {
    throw refuse("the last step needs a recent MFA code", "steps");
  }
  if (steps.some((s) => s.who === "finance")) {
    await assertFinanceReachable(ctx, c);
  }
  const before = await view(tx, c);
  const version = before.version + 1;
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_run_chain_versions (company_id, version, steps,
       set_by, set_at) VALUES ($1, $2, $3::jsonb, $4, $5)`,
    [c, version, JSON.stringify(steps), ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-run-chain.updated", entityType: "pay-run-chain",
    entityId: c, data: { version, chainWho: steps.map((s) => s.who) } });
  return view(tx, c);
}

/** Whether this caller may sign the step, by the step's own rule. */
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

/**
 * Signs the next step of a run's chain. Order of refusals: not a draft
 * (409), no chain (the approve route), already signed an earlier step
 * (403 SOD_VIOLATION), the step is not yours by role or grant (403),
 * the step needs a recent MFA code (403). The last signature approves
 * the run through the same finaliser as the single approval.
 */
export async function signOffPayRun(ctx: ReqCtx<unknown, unknown,
  { id: string }>): Promise<PayRun> {
  const { tx } = ctx;
  const c = ctx.tenant!.companyId;
  const r = await loadRun(tx, c, ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("RUN_NOT_DRAFT");
  if (r.chain === null) {
    throw refuse("this run has no sign-off chain; use approve", "id");
  }
  const signed = await tx.query<{ step: number; signed_by: string }>(
    `SELECT step, signed_by FROM pay_run_signoffs
     WHERE company_id = $1 AND pay_run_id = $2 ORDER BY step`, [c, r.id]);
  if (signed.some((s) => s.signed_by === ctx.user!.id)) {
    throw new ApiError("SOD_VIOLATION");
  }
  const step = signed.length + 1;
  const def = r.chain[step - 1];
  if (def === undefined) throw new ApiError("RUN_NOT_DRAFT");
  if (!(await mayCarry(ctx, def.who))) throw new ApiError("FORBIDDEN");
  refuseStoredStops(r.attention);
  if (def.mfaStepUp) {
    if (!ctx.session!.mfa) throw new ApiError("MFA_REQUIRED");
    checkRecentMfa({ user: ctx.user!, session: ctx.session! },
      ctx.deps.now(), ctx.deps.mfaRecentMinutes);
  }
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_run_signoffs (company_id, pay_run_id, step,
       signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, r.id, step, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-run.signed-off", entityType: "pay-run", entityId: r.id,
    data: { year: r.year, month: r.month, signStep: step,
      signWho: def.who, signOf: r.chain.length } });
  if (step === 2) await auditOneOffsSeen(tx, c, ctx.user!.id, r, at);
  if (step === r.chain.length) return finalisePayRun(ctx, r);
  return toPayRunIn(tx, await loadRun(tx, c, r.id));
}
