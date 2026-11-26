import type { SubjectHandler } from "../approvals/subjects";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import { toMoney } from "../db/money";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { issueSeals } from "../verify/seal";
import {
  absNetTotal,
  correctionDiff,
  loadCorrection,
  slipsOfRun,
  type CorrectionRowDb,
} from "./view";

const ym = (r: CorrectionRowDb) =>
  `${r.year}-${String(r.month).padStart(2, "0")}`;

/** The current payslips the correction replaces get `superseded_by`. */
async function supersede(ctx: ReqCtx, r: CorrectionRowDb): Promise<void> {
  const c = ctx.tenant!.companyId;
  const fresh = await slipsOfRun(ctx.tx, ctx.deps, c, r.correction_run_id);
  for (const p of fresh) {
    await ctx.tx.query(`UPDATE payslips SET superseded_by = $3
      WHERE company_id = $1 AND id = ANY ($2::uuid[]) AND employee_id = $4
        AND superseded_by IS NULL`,
    [c, r.base_payslip_ids, p.id, p.employeeId]);
  }
  await ctx.tx.query(`UPDATE payslip_seals SET status = 'superseded'
    WHERE company_id = $1 AND payslip_id = ANY ($2::uuid[])`,
  [c, r.base_payslip_ids]);
}

async function approve(ctx: ReqCtx, r: CorrectionRowDb, at: string) {
  const c = ctx.tenant!.companyId;
  await ctx.tx.query(`UPDATE pay_runs SET status = 'approved',
      approved_by = $3, approved_at = $4
    WHERE company_id = $1 AND id = $2`,
  [c, r.correction_run_id, ctx.user!.id, at]);
  await supersede(ctx, r);
  await issueSeals(ctx.tx, ctx.deps, c, r.correction_run_id, ctx.user!.id);
}

/** Closes the record (and voids its run unless approved). */
async function close(ctx: ReqCtx, id: string,
  outcome: "approved" | "rejected" | "cancelled"): Promise<void> {
  const c = ctx.tenant!.companyId;
  const r = await loadCorrection(ctx.tx, c, id, true);
  const at = ctx.deps.now().toISOString();
  if (outcome === "approved") await approve(ctx, r, at);
  else {
    await ctx.tx.query(`UPDATE pay_runs SET status = 'void', voided_at = $3
      WHERE company_id = $1 AND id = $2`, [c, r.correction_run_id, at]);
  }
  await ctx.tx.query(`UPDATE pay_run_corrections SET status = $3,
    closed_at = $4 WHERE company_id = $1 AND id = $2`, [c, id, outcome, at]);
  await ownerAudit(ctx.tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: `correction.${outcome}`, entityType: "pay-run-correction",
    entityId: id, data: { originalRunId: r.original_run_id } });
}

export const closeCorrection = close;

/**
 * The correction's side of Plan 6's spine (Ruling 18): owner only, a
 * locked chain, MFA to decide, the creator excluded as submitter.
 */
export function payRunCorrectionSubject(deps: HandlerDeps)
  : SubjectHandler {
  return {
    type: "pay-run-correction",
    mfaToDecide: true,
    chainLocked: true,
    async facts(tx: Db, companyId: string, subjectId: string) {
      const r = await loadCorrection(tx, companyId, subjectId);
      const total = absNetTotal(await correctionDiff(tx, deps, companyId,
        r));
      return { claimantEmployeeId: null, claimantUserId: null,
        claimantUserIds: [], makerUserIds: [r.created_by],
        lineManagerUserId: null, total, overLimit: false,
        summary: { employeeName: `${r.base_payslip_ids.length} employees`,
          title: `Pay run correction ${ym(r)}`, total: toMoney(total),
          flagCodes: [r.category] } };
    },
    async canView(ctx: ReqCtx) {
      return ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";
    },
    async onClosed(ctx, subjectId, outcome) {
      await close(ctx, subjectId, outcome === "approved" ? "approved"
        : "rejected");
    },
  };
}
