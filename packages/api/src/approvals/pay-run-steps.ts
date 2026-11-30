import {
  PAY_RUN_STEP_KINDS,
  type ApprovalDecision,
  type ApprovalTask,
  type ApprovalView,
  type ApproverSpec,
  type ChainStep,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { toMoney } from "../db/money";
import { mayCarry, signOffPayRun } from "../payroll/chain";
import { loadRun } from "../payroll/pay-runs";
import { dubaiDate } from "../time/dubai";
import { ageDays } from "./requests";

/**
 * A pay run's chain steps in the approvals inbox, one kind per step
 * (`pay-run-step-hr`, `-finance`, `-owner`). The task is derived live
 * from the draft run and its signatures, so it appears when the step
 * before signs and is gone once the step signs or the run is voided;
 * nothing is stored twice. The task id is the run id, and approving it
 * is `signOffPayRun`, the one way to sign a step.
 */
interface Row { id: string; chain: ChainStep[]; year: number; month: number;
  net: string | null }
interface Sign { pay_run_id: string; step: number; signed_by: string;
  signed_at: string }

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const approverOf = (who: ChainStep["who"]): ApproverSpec =>
  who === "finance" ? { kind: "grant", grant: "approve" }
    : { kind: "role", role: who };

const signs = (ctx: ReqCtx, ids: string[]) => ctx.tx.query<Sign>(
  `SELECT pay_run_id, step, signed_by, signed_at FROM pay_run_signoffs
   WHERE company_id = $1 AND pay_run_id = ANY($2::uuid[])
   ORDER BY pay_run_id, step`, [ctx.tenant!.companyId, ids]);

/** The steps this caller may sign now, oldest run first. */
export async function payRunStepTasks(ctx: ReqCtx): Promise<ApprovalTask[]> {
  const role = ctx.tenant!.role;
  if (role !== "owner" && role !== "hr") return [];
  const runs = await ctx.tx.query<Row & { created_at: string }>(
    `SELECT id, chain, year, month, net::text AS net, created_at
     FROM pay_runs WHERE company_id = $1 AND status = 'draft'
       AND chain IS NOT NULL ORDER BY created_at, id`,
    [ctx.tenant!.companyId]);
  if (runs.length === 0) return [];
  const all = await signs(ctx, runs.map((r) => r.id));
  const today = dubaiDate(ctx.deps.now());
  const out: ApprovalTask[] = [];
  for (const r of runs) {
    const mine = all.filter((s) => s.pay_run_id === r.id);
    const def = r.chain[mine.length];
    if (def === undefined || mine.some((s) => s.signed_by === ctx.user!.id)
      || !(await mayCarry(ctx, def.who))) continue;
    const since = mine[mine.length - 1]?.signed_at ?? r.created_at;
    out.push({ approvalId: r.id, subjectType: PAY_RUN_STEP_KINDS[def.who],
      subjectId: r.id, stepOrder: mine.length + 1,
      stepCount: r.chain.length, submittedAt: since,
      ageDays: ageDays(since, today),
      summary: { employeeName: "Payroll",
        title: `${MONTHS[r.month - 1]} ${r.year} pay run`,
        total: r.net === null ? null : toMoney(fils(BigInt(r.net))),
        flagCodes: [] } });
  }
  return out;
}

async function viewOf(ctx: ReqCtx, runId: string): Promise<ApprovalView> {
  const r = await loadRun(ctx.tx, ctx.tenant!.companyId, runId);
  const mine = await signs(ctx, [runId]);
  const chain = r.chain ?? [];
  const next = r.status === "draft" ? mine.length + 1 : null;
  return { id: r.id, subjectType: PAY_RUN_STEP_KINDS[chain[0]?.who ?? "hr"],
    subjectId: r.id,
    status: r.status === "approved" ? "approved"
      : r.status === "void" ? "cancelled" : "pending",
    currentStep: next === null || next > chain.length ? null : next,
    createdAt: r.created_at,
    steps: chain.map((s, i) => {
      const hit = mine.find((m) => m.step === i + 1);
      return { order: i + 1, approver: approverOf(s.who),
        status: hit !== undefined ? "approved"
          : r.status === "draft" && i + 1 === next ? "pending"
            : r.status === "draft" ? "waiting" : "cancelled",
        decidedBy: hit?.signed_by ?? null, decidedAt: hit?.signed_at ?? null,
        note: null };
    }) };
}

/**
 * Signs the step of the run named by an inbox task, through
 * `signOffPayRun` (so its role, grant, order, separation-of-duties and
 * MFA checks all apply). Null when the id is no run the caller's role
 * reaches, so the caller falls to the ordinary approval lookup.
 */
export async function approvePayRunStep(ctx: ReqCtx<ApprovalDecision,
  unknown, { id: string }>): Promise<ApprovalView | null> {
  const role = ctx.tenant!.role;
  if (role !== "owner" && role !== "hr") return null;
  const found = await ctx.tx.query<{ id: string }>(
    `SELECT id FROM pay_runs WHERE company_id = $1 AND id = $2`,
    [ctx.tenant!.companyId, ctx.params.id]);
  if (found.length === 0) return null;
  const r = await loadRun(ctx.tx, ctx.tenant!.companyId, ctx.params.id,
    true);
  if (r.status === "draft" && r.chain !== null) {
    const [row] = await ctx.tx.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pay_run_signoffs
       WHERE company_id = $1 AND pay_run_id = $2`,
      [ctx.tenant!.companyId, r.id]);
    if (ctx.body.stepOrder !== row!.n + 1) {
      throw new ApiError("APPROVAL_STEP_CHANGED");
    }
  }
  await signOffPayRun(ctx as unknown as ReqCtx<unknown, unknown,
    { id: string }>);
  return viewOf(ctx, r.id);
}
