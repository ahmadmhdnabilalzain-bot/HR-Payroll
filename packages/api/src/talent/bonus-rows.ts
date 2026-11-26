import {
  BONUS_NOTE,
  type BonusProposal,
  type ProposalStatus,
} from "@payroll/contract";
import { fils, type TraceLine } from "@payroll/engine";
import { isoTimestamp } from "../db/db";
import { toMoney } from "../db/money";
import type { ReqCtx } from "../http/context";
import { co, found } from "./ctx";
import { personRefs } from "./people";
import { sealer } from "./seal";

/** What `body_enc` seals: never stored or audited in clear. */
export interface ProposalBody {
  amount: string;
  trace: TraceLine[];
  editReason: string | null;
  rejectReason: string | null;
}

export interface ProposalRow {
  id: string; cycle_id: string; appraisal_id: string; employee_id: string;
  rating: number; body_enc: string; kind: "plan" | "edited";
  status: ProposalStatus; pay_code: string; pay_year: number;
  pay_month: number; proposed_by: string; edited_by: string | null;
  approved_by: string | null; approved_at: string | null;
  pay_run_id: string | null;
}

export const TABLE = "bonus_proposals";

export async function proposalBox(ctx: ReqCtx) {
  return sealer(ctx, TABLE, "body_enc");
}

export async function proposalRow(ctx: ReqCtx, id: string, lock = false)
  : Promise<ProposalRow> {
  const [r] = await ctx.tx.query<ProposalRow>(
    `SELECT * FROM bonus_proposals WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [co(ctx), id]);
  return found(r);
}

export async function toProposals(ctx: ReqCtx, rows: ProposalRow[],
  label: (cycleId: string) => Promise<string>): Promise<BonusProposal[]> {
  const box = await proposalBox(ctx);
  const refs = await personRefs(ctx.tx, co(ctx),
    rows.map((r) => r.employee_id));
  const out: BonusProposal[] = [];
  for (const r of rows) {
    const b = box.open<ProposalBody>(r.id, r.body_enc);
    out.push({ id: r.id, cycleId: r.cycle_id, appraisalId: r.appraisal_id,
      employee: refs.get(r.employee_id)!, rating: r.rating,
      amount: toMoney(fils(BigInt(b.amount))), kind: r.kind,
      status: r.status, payCode: r.pay_code,
      payPeriod: { year: r.pay_year, month: r.pay_month },
      label: await label(r.cycle_id), trace: b.trace,
      proposedBy: r.proposed_by, editedBy: r.edited_by,
      approvedBy: r.approved_by,
      approvedAt: r.approved_at === null ? null
        : isoTimestamp(r.approved_at),
      payRunId: r.pay_run_id, note: BONUS_NOTE });
  }
  return out;
}

/** Plan labels by cycle (the label lives in the plan). */
export function labeller(ctx: ReqCtx) {
  const cache = new Map<string, string>();
  return async (cycleId: string) => {
    if (!cache.has(cycleId)) {
      const [p] = await ctx.tx.query<{ label: string }>(
        `SELECT body->>'label' AS label FROM bonus_plans
         WHERE company_id = $1 AND cycle_id = $2`, [co(ctx), cycleId]);
      cache.set(cycleId, p?.label ?? "Bonus");
    }
    return cache.get(cycleId)!;
  };
}
