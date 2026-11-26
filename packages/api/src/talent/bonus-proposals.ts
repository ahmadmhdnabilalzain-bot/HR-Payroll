import type {
  BonusEdit,
  BonusPlanPut,
  BonusReject,
  ProposalStatus,
} from "@payroll/contract";
import { parseAed } from "../db/money";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadEmployee, type EmployeeRow } from "../people/employees";
import { audit } from "./audit";
import { co, nowIso, today, type IdCtx } from "./ctx";
import { cycleRow } from "./cycles";
import { editedTrace, payCodeFor, proposeBonus } from "./bonus-calc";
import { planRow } from "./bonus-plans";
import {
  labeller,
  proposalBox,
  proposalRow,
  toProposals,
  type ProposalBody,
  type ProposalRow,
} from "./bonus-rows";

type Skip = { employeeId: string;
  reason: "employee-left" | "no-basic-salary" };

const firstDay = (p: { year: number; month: number }) =>
  `${p.year}-${String(p.month).padStart(2, "0")}-01`;

/** Left (Dubai today) or leaving before the pay period starts. */
function skipReason(e: EmployeeRow, plan: BonusPlanPut, now: string)
  : Skip["reason"] | null {
  const lw = e.lastWorkingDate;
  if (lw !== null && (lw < now || lw < firstDay(plan.payPeriod))) {
    return "employee-left";
  }
  const basic = e.salary?.find((c) => c.code === "basic");
  return basic === undefined ? "no-basic-salary" : null;
}

/** One proposal per appraisal; a second call creates nothing. */
export async function generateProposals(ctx: IdCtx) {
  const c = await cycleRow(ctx.tx, co(ctx), ctx.params.id);
  if (c.status !== "closed") throw new ApiError("CYCLE_NOT_CLOSED");
  const plan = await planRow(ctx, c.id, true);
  if (plan === null) throw new ApiError("BONUS_PLAN_MISSING");
  await ctx.tx.query(`UPDATE bonus_plans SET locked = true
    WHERE company_id = $1 AND cycle_id = $2`, [co(ctx), c.id]);
  const rows = await ctx.tx.query<{ id: string; employee_id: string;
    final_rating: number }>(
    `SELECT id, employee_id, final_rating FROM appraisals
     WHERE company_id = $1 AND cycle_id = $2 ORDER BY id`, [co(ctx), c.id]);
  const created: string[] = [];
  const existing: string[] = [];
  const skipped: Skip[] = [];
  const box = await proposalBox(ctx);
  for (const a of rows) {
    const e = await loadEmployee(ctx.tx, ctx.deps, co(ctx), a.employee_id);
    const why = skipReason(e, plan.body, today(ctx));
    if (why !== null) {
      skipped.push({ employeeId: a.employee_id, reason: why });
      continue;
    }
    const basic = e.salary!.find((x) => x.code === "basic")!;
    const bps = plan.body.bpsByRating.find((x) =>
      x.rating === a.final_rating)?.bps ?? 0;
    const p = proposeBonus({ basicMonthly: basic.amount,
      rating: a.final_rating, bps, rounding: plan.body.rounding,
      salaryVersion: e.salaryVersion });
    const id = ctx.deps.newId();
    const body: ProposalBody = { amount: p.amount.toString(),
      trace: [p.trace], editReason: null, rejectReason: null };
    const ins = await ctx.tx.query<{ id: string }>(
      `INSERT INTO bonus_proposals (id, company_id, cycle_id, appraisal_id,
         employee_id, rating, body_enc, kind, status, pay_code, pay_year,
         pay_month, proposed_by, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'plan', 'proposed', $8, $9, $10,
         $11, $12) ON CONFLICT (appraisal_id) DO NOTHING RETURNING id`,
      [id, co(ctx), c.id, a.id, a.employee_id, a.final_rating,
        box.seal(id, body), payCodeFor(id), plan.body.payPeriod.year,
        plan.body.payPeriod.month, ctx.user!.id, nowIso(ctx)]);
    if (ins.length > 0) created.push(id);
    else existing.push(await existingId(ctx, a.id));
  }
  await audit(ctx, "bonus.proposals.generated", "appraisal-cycle", c.id,
    { created: created.length, existing: existing.length,
      skipped: skipped.length });
  const all = await ctx.tx.query<ProposalRow>(
    `SELECT * FROM bonus_proposals WHERE company_id = $1
     AND id = ANY($2::uuid[]) ORDER BY id`, [co(ctx), created]);
  return { created: await toProposals(ctx, all, labeller(ctx)), existing,
    skipped };
}

async function existingId(ctx: ReqCtx, appraisalId: string) {
  const [r] = await ctx.tx.query<{ id: string }>(
    `SELECT id FROM bonus_proposals WHERE company_id = $1
     AND appraisal_id = $2`, [co(ctx), appraisalId]);
  return r!.id;
}

type ListQ = { cycleId?: string; status?: ProposalStatus; year?: number;
  month?: number };

export async function listProposals(ctx: ReqCtx<unknown, ListQ>) {
  const q = ctx.query;
  const rows = (await ctx.tx.query<ProposalRow>(
    `SELECT * FROM bonus_proposals WHERE company_id = $1
     ORDER BY created_at, id`, [co(ctx)])).filter((r) =>
    (q.cycleId === undefined || r.cycle_id === q.cycleId) &&
    (q.status === undefined || r.status === q.status) &&
    (q.year === undefined || r.pay_year === q.year) &&
    (q.month === undefined || r.pay_month === q.month));
  return { items: await toProposals(ctx, rows, labeller(ctx)) };
}

export async function oneProposal(ctx: ReqCtx, id: string) {
  return (await toProposals(ctx, [await proposalRow(ctx, id)],
    labeller(ctx)))[0]!;
}

async function proposedOnly(ctx: ReqCtx, id: string) {
  const r = await proposalRow(ctx, id, true);
  if (r.status !== "proposed") throw new ApiError("PROPOSAL_NOT_PROPOSED");
  return r;
}

/** HR types the amount; the trace records the edit (no reason). */
export async function editProposal(ctx: IdCtx<BonusEdit>) {
  const r = await proposedOnly(ctx, ctx.params.id);
  const box = await proposalBox(ctx);
  const b = box.open<ProposalBody>(r.id, r.body_enc);
  const amount = parseAed(ctx.body.amount);
  const next: ProposalBody = { ...b, amount: amount.toString(),
    trace: [...b.trace, editedTrace(amount, ctx.user!.id)],
    editReason: ctx.body.reason };
  await ctx.tx.query(
    `UPDATE bonus_proposals SET body_enc = $3, kind = 'edited',
       edited_by = $4 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, box.seal(r.id, next), ctx.user!.id]);
  await audit(ctx, "bonus.proposal.edited", "bonus-proposal", r.id);
  return oneProposal(ctx, r.id);
}

/** Owner with MFA (route); never the generator or the editor. */
export async function approveProposal(ctx: IdCtx) {
  const r = await proposedOnly(ctx, ctx.params.id);
  if (r.proposed_by === ctx.user!.id || r.edited_by === ctx.user!.id) {
    throw new ApiError("SOD_VIOLATION");
  }
  await ctx.tx.query(
    `UPDATE bonus_proposals SET status = 'approved', approved_by = $3,
       approved_at = $4 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "bonus.proposal.approved", "bonus-proposal", r.id);
  return oneProposal(ctx, r.id);
}

export async function rejectProposal(ctx: IdCtx<BonusReject>) {
  const r = await proposedOnly(ctx, ctx.params.id);
  const box = await proposalBox(ctx);
  const b = box.open<ProposalBody>(r.id, r.body_enc);
  await ctx.tx.query(
    `UPDATE bonus_proposals SET status = 'rejected', rejected_by = $3,
       body_enc = $4 WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, ctx.user!.id,
      box.seal(r.id, { ...b, rejectReason: ctx.body.reason })]);
  await audit(ctx, "bonus.proposal.rejected", "bonus-proposal", r.id);
  return oneProposal(ctx, r.id);
}
