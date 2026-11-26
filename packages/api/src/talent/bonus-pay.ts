import {
  PAY_INPUT_NOTE,
  type BonusIncluded,
  type BonusPayInput,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadRun } from "../payroll/pay-runs";
import { payslipsOfRun } from "../payroll/payslips";
import { audit } from "./audit";
import { co, type IdCtx } from "./ctx";
import { oneProposal } from "./bonus-proposals";
import { labeller, proposalRow, toProposals, type ProposalRow } from
  "./bonus-rows";

/**
 * The bonus reaches pay only by hand (Ruling 11): HR pastes the entry
 * into a pay run, then marks the proposal included against the line.
 * Nothing under src/payroll reads proposals.
 */
export async function payInputs(ctx: ReqCtx<unknown, { year: number;
  month: number }>): Promise<{ items: BonusPayInput[] }> {
  const rows = await ctx.tx.query<ProposalRow>(
    `SELECT * FROM bonus_proposals WHERE company_id = $1
     AND status = 'approved' AND pay_year = $2 AND pay_month = $3
     ORDER BY created_at, id`, [co(ctx), ctx.query.year, ctx.query.month]);
  const ps = await toProposals(ctx, rows, labeller(ctx));
  return { items: ps.map((p) => ({ proposalId: p.id, entry: {
    employeeId: p.employee.employeeId, oneOffs: [{ code: p.payCode,
      label: p.label, amount: p.amount,
      sifBucket: "otherAllowances" as const }] }, note: PAY_INPUT_NOTE })) };
}

/** Plan 3's run by id; 404 when absent. */
export function loadPayRun(ctx: ReqCtx, id: string) {
  return loadRun(ctx.tx, co(ctx), id);
}

/** Plan 3's decrypted payslip of one employee in a run, or null. */
export async function loadRunPayslip(ctx: ReqCtx, payRunId: string,
  employeeId: string) {
  const slips = await payslipsOfRun(ctx.tx, ctx.deps, co(ctx), payRunId);
  return slips.find((s) => s.employeeId === employeeId) ?? null;
}

/** Approved proposal; same period; the line is there; run approved. */
export async function markIncluded(ctx: IdCtx<BonusIncluded>) {
  const r = await proposalRow(ctx, ctx.params.id, true);
  if (r.status !== "approved") throw new ApiError("PROPOSAL_NOT_APPROVED");
  const run = await loadPayRun(ctx, ctx.body.payRunId);
  if (run.year !== r.pay_year || run.month !== r.pay_month) {
    throw new ApiError("BONUS_RUN_MISMATCH");
  }
  const p = (await toProposals(ctx, [r], labeller(ctx)))[0]!;
  const slip = await loadRunPayslip(ctx, run.id, r.employee_id);
  const line = slip?.lines.find((l) => l.kind === "one-off" &&
    l.code === r.pay_code && l.amount === p.amount);
  if (line === undefined) throw new ApiError("BONUS_NOT_IN_RUN");
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  await ctx.tx.query(
    `UPDATE bonus_proposals SET status = 'included', pay_run_id = $3
     WHERE company_id = $1 AND id = $2`, [co(ctx), r.id, run.id]);
  await audit(ctx, "bonus.proposal.included", "bonus-proposal", r.id,
    { payRunId: run.id });
  return oneProposal(ctx, r.id);
}
