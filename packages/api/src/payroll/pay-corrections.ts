import {
  DEFAULT_PAY_RUN_CHAIN,
  type ChainStep,
  type PayCorrection,
  type PayCorrectionCreate,
  type PayCorrectionList,
  type PayCorrectionQuery,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import { checkRecentMfa } from "../auth/guard";
import { parseAed } from "../db/money";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { mayCarry } from "./chain";
import { applyEffects } from "./pay-correction-effects";
import { refuseIfFileOut } from "./pay-correction-file";
import {
  loadCorrection,
  openLines,
  sealerOf,
  toView,
  type CorrectionRow,
} from "./pay-correction-store";
import { loadRun } from "./pay-runs";
import { payslipsOfRun } from "./payslips";

/**
 * Pay corrections after sign-off (spec 7a, LEDGER 24ac pattern). One
 * person prepares (step 1); the run's own chain is then walked: a
 * different person at each step, a recent MFA code where the step asks
 * for it (the last always does). The run, its snapshot and payslips are
 * never changed.
 */
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

/** The two-step default (HR prepares, the owner signs) when no chain. */
const FALLBACK: readonly ChainStep[] = [
  DEFAULT_PAY_RUN_CHAIN[0]!, { who: "owner", mfaStepUp: true }];

const co = (ctx: { tenant: { companyId: string } | null }) =>
  ctx.tenant!.companyId;

async function approvedRun(ctx: IdCtx | ReqCtx<PayCorrectionCreate,
  unknown, { id: string }>, runId: string, lock = false) {
  const run = await loadRun(ctx.tx, co(ctx), runId, lock);
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  return run;
}

export async function createPayCorrection(ctx: ReqCtx<PayCorrectionCreate,
  unknown, { id: string }>): Promise<Reply> {
  const { tx, deps, body } = ctx;
  const c = co(ctx);
  const run = await approvedRun(ctx, ctx.params.id, true);
  const inRun = new Set((await payslipsOfRun(tx, deps, c, run.id))
    .map((p) => p.employeeId));
  const outside = new Set(body.lines.filter((l) =>
    !inRun.has(l.employeeId)).map((l) => l.employeeId));
  if (outside.size > 0) {
    throw new ApiError("PAY_CORRECTION_PERSON_NOT_IN_RUN", undefined,
      { count: String(outside.size) });
  }
  const onFile = body.lines.some((l) => l.onFile === true);
  if (onFile) await refuseIfFileOut(tx, deps, c, run.id);
  const id = deps.newId();
  const at = deps.now().toISOString();
  const s = await sealerOf(tx, deps, c, "pay_corrections");
  const ls = await sealerOf(tx, deps, c, "pay_correction_lines");
  await tx.query(
    `INSERT INTO pay_corrections (id, company_id, pay_run_id, status,
       reason_enc, chain, line_count, changes_salary_file, prepared_by,
       prepared_at) VALUES ($1, $2, $3, 'draft', $4, $5::jsonb, $6, $7,
       $8, $9)`,
    [id, c, run.id, s.seal("reason_enc", id, body.reason),
      JSON.stringify(run.chain ?? FALLBACK), body.lines.length, onFile,
      ctx.user!.id, at]);
  let position = 0;
  for (const l of body.lines) {
    const lid = deps.newId();
    await tx.query(
      `INSERT INTO pay_correction_lines (id, company_id, correction_id,
         position, employee_id, kind, direction, on_file, body_enc)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [lid, c, id, ++position, l.employeeId, l.kind, l.direction,
        l.onFile === true, ls.seal("body_enc", lid, JSON.stringify({
          amountFils: parseAed(l.amount).toString(),
          note: l.note ?? null }))]);
  }
  await tx.query(
    `INSERT INTO pay_correction_signoffs (company_id, correction_id, step,
       signed_by, signed_at) VALUES ($1, $2, 1, $3, $4)`,
  [c, id, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-correction.created", entityType: "pay-correction",
    entityId: id, data: { count: body.lines.length, year: run.year,
      month: run.month } });
  return new Reply(201, await toView(tx, deps, c,
    await loadCorrection(tx, c, id)));
}

export async function listPayCorrections(ctx: ReqCtx<unknown,
  PayCorrectionQuery, { id: string }>): Promise<PayCorrectionList> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const run = await loadRun(tx, c, ctx.params.id);
  const rows = await tx.query<CorrectionRow>(
    `SELECT * FROM pay_corrections WHERE company_id = $1
     AND pay_run_id = $2 AND ($3::text IS NULL OR status = $3::text)
     ORDER BY prepared_at DESC, id`, [c, run.id, ctx.query.status ?? null]);
  const items: PayCorrection[] = [];
  for (const r of rows) items.push(await toView(tx, deps, c, r));
  return { items };
}

export async function getPayCorrection(ctx: IdCtx): Promise<PayCorrection> {
  const c = co(ctx);
  return toView(ctx.tx, ctx.deps, c,
    await loadCorrection(ctx.tx, c, ctx.params.id));
}

async function openDraft(ctx: IdCtx) {
  const r = await loadCorrection(ctx.tx, co(ctx), ctx.params.id, true);
  if (r.status !== "draft") throw new ApiError("PAY_CORRECTION_NOT_DRAFT");
  return r;
}

/**
 * Signs the next step. Order of refusals: not a draft (409), the run is
 * no longer approved (409), already signed an earlier step (403
 * SOD_VIOLATION), the step is not yours by role or grant (403), the
 * step needs a recent MFA code (403). The last signature signs the
 * correction off and applies its effects in the same transaction.
 */
export async function signOffPayCorrection(ctx: IdCtx):
  Promise<PayCorrection> {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await openDraft(ctx);
  const run = await approvedRun(ctx, r.pay_run_id, true);
  const signed = await tx.query<{ signed_by: string }>(
    `SELECT signed_by FROM pay_correction_signoffs WHERE company_id = $1
     AND correction_id = $2`, [c, r.id]);
  if (signed.some((s) => s.signed_by === ctx.user!.id)) {
    throw new ApiError("SOD_VIOLATION");
  }
  const step = signed.length + 1;
  const def = r.chain[step - 1];
  if (def === undefined) throw new ApiError("PAY_CORRECTION_NOT_DRAFT");
  if (!(await mayCarry(ctx, def.who))) throw new ApiError("FORBIDDEN");
  if (def.mfaStepUp) {
    if (!ctx.session!.mfa) throw new ApiError("MFA_REQUIRED");
    checkRecentMfa({ user: ctx.user!, session: ctx.session! }, deps.now(),
      deps.mfaRecentMinutes);
  }
  const last = step === r.chain.length;
  if (last && r.changes_salary_file) {
    await refuseIfFileOut(tx, deps, c, run.id);
  }
  const at = deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_correction_signoffs (company_id, correction_id, step,
       signed_by, signed_at) VALUES ($1, $2, $3, $4, $5)`,
    [c, r.id, step, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-correction.step-signed", entityType: "pay-correction",
    entityId: r.id, data: { signStep: step, signWho: def.who,
      signOf: r.chain.length, year: run.year, month: run.month } });
  if (last) {
    const s = await sealerOf(tx, deps, c, "pay_corrections");
    const reason = s.open("reason_enc", r.id, r.reason_enc)!;
    const effects = await applyEffects(tx, deps, c, r, reason,
      await openLines(tx, deps, c, r.id), ctx.user!.id, at);
    await tx.query(
      `UPDATE pay_corrections SET status = 'signed-off', decided_by = $3,
         decided_at = $4, effects_enc = $5 WHERE company_id = $1
       AND id = $2`, [c, r.id, ctx.user!.id, at,
        s.seal("details_enc", r.id, JSON.stringify(effects))]);
    await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
      action: "pay-correction.signed-off", entityType: "pay-correction",
      entityId: r.id, data: { count: effects.length, year: run.year,
        month: run.month } });
  }
  return toView(tx, deps, c, await loadCorrection(tx, c, r.id));
}

async function close(ctx: IdCtx, status: "declined" | "void") {
  const { tx, deps } = ctx;
  const c = co(ctx);
  const r = await openDraft(ctx);
  if (status === "void" && ctx.tenant!.role !== "owner" &&
    r.prepared_by !== ctx.user!.id) {
    throw new ApiError("FORBIDDEN");
  }
  const at = deps.now().toISOString();
  await tx.query(
    `UPDATE pay_corrections SET status = $3, decided_by = $4,
       decided_at = $5 WHERE company_id = $1 AND id = $2`,
    [c, r.id, status, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: `pay-correction.${status}`, entityType: "pay-correction",
    entityId: r.id, data: { count: r.line_count } });
  return toView(tx, deps, c, await loadCorrection(tx, c, r.id));
}

export const declinePayCorrection = (ctx: IdCtx) => close(ctx, "declined");
export const voidPayCorrection = (ctx: IdCtx) => close(ctx, "void");
