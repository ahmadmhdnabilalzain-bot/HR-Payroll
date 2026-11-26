import type { OwnerBrief } from "@payroll/contract";
import { fils } from "@payroll/engine";
import { inbox } from "../approvals/requests";
import type { SubjectHandlers } from "../approvals/subjects";
import { computeCompliance } from "../compliance/service";
import type { Db } from "../db/db";
import { deadlinesBetween } from "../deadlines/service";
import { checklist } from "../evidence/readiness-facts";
import { computeGate } from "../gate/ack";
import type { ReqCtx } from "../http/context";
import { periodBounds } from "../leave/days";
import { gratuityLiability } from "../reports/liability";
import { dubaiDate } from "../time/dubai";
import { buildBrief, type BriefFacts } from "./brief";

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function draftRuns(ctx: ReqCtx, c: string) {
  const rows = await ctx.tx.query<{ id: string }>(`SELECT id FROM pay_runs
    WHERE company_id = $1 AND status = 'draft' AND kind = 'regular'
    ORDER BY year, month, id`, [c]);
  const out: BriefFacts["draftRuns"] = [];
  for (const r of rows) {
    const g = await computeGate(ctx.tx, ctx.deps, c, r.id);
    out.push({ id: r.id, status: g.status, openFindings: g.findings
      .filter((f) => f.severity === "error" || (f.severity === "review" &&
        f.acknowledged === null)).length });
  }
  return out;
}

async function payroll(tx: Db, c: string): Promise<BriefFacts["payroll"]> {
  const runs = await tx.query<{ year: number; month: number; gross: bigint;
    employee_count: number }>(`SELECT year, month, gross, employee_count
    FROM pay_runs WHERE company_id = $1 AND status = 'approved'
      AND kind = 'regular' ORDER BY year DESC, month DESC LIMIT 2`, [c]);
  const [last, prev] = runs;
  if (last === undefined) {
    return { period: null, gross: null, previousGross: null, headcount: 0,
      joiners: 0, leavers: 0 };
  }
  const { first, last: end } = periodBounds(last);
  const [m] = await tx.query<{ j: number; l: number }>(`SELECT
      count(*) FILTER (WHERE joining_date BETWEEN $2 AND $3)::int AS j,
      count(*) FILTER (WHERE last_working_date BETWEEN $2 AND $3)::int AS l
    FROM employees WHERE company_id = $1`, [c, first, end]);
  return { period: { year: last.year, month: last.month },
    gross: fils(BigInt(last.gross)),
    previousGross: prev === undefined ? null : fils(BigInt(prev.gross)),
    headcount: last.employee_count, joiners: m?.j ?? 0, leavers: m?.l ?? 0 };
}

/** GET /v1/owner/brief (owner, hr). */
export async function ownerBrief(ctx: ReqCtx, handlers: SubjectHandlers)
  : Promise<OwnerBrief> {
  const c = ctx.tenant!.companyId;
  const asOf = dubaiDate(ctx.deps.now());
  const [pending] = await ctx.tx.query<{ n: number }>(`SELECT count(*)::int
    AS n FROM pay_run_corrections WHERE company_id = $1
      AND status = 'pending'`, [c]);
  const ready = await checklist(ctx.tx, ctx.deps, c);
  return buildBrief({ asOf, role: ctx.tenant!.role as "owner" | "hr",
    draftRuns: await draftRuns(ctx, c),
    approvalsWaiting: (await inbox(ctx, handlers)).length,
    correctionsPending: pending?.n ?? 0,
    deadlines: await deadlinesBetween(ctx.tx, ctx.deps, c,
      addDays(asOf, -45), addDays(asOf, 45)),
    compliance: await computeCompliance(ctx.tx, ctx.deps, c),
    readinessOpen: ready.summary.open, payroll: await payroll(ctx.tx, c),
    liability: await gratuityLiability(ctx.tx, ctx.deps, c, asOf) });
}
