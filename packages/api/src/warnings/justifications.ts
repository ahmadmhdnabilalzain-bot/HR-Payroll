import type {
  DayJustification,
  DayJustificationCreate,
  DayJustificationDecision,
  DayJustificationStatus,
} from "@payroll/contract";
import { auditFor } from "../audit/hr-audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { employeeInScope } from "../people/employee-scope";
import { inScope, viewerScope } from "../people/redact";
import { dubaiDate } from "../time/dubai";
import { co } from "./access";

interface Row {
  id: string; employee_id: string; manager_id: string | null; day: string;
  fact_kind: DayJustification["factKind"]; reason: string;
  status: DayJustificationStatus; submitted_by: string;
  submitted_by_role: string; submitted_at: string;
  decided_by: string | null; decided_at: string | null;
  decision_note: string | null;
}

const SELECT = `SELECT j.*, e.manager_id FROM day_justifications j
  JOIN employees e ON e.company_id = j.company_id AND e.id = j.employee_id
  WHERE j.company_id = $1`;

const view = (r: Row): DayJustification => ({ id: r.id,
  employeeId: r.employee_id, date: r.day, factKind: r.fact_kind,
  reason: r.reason, status: r.status, submittedBy: r.submitted_by,
  submittedByRole: r.submitted_by_role, submittedAt: r.submitted_at,
  decidedBy: r.decided_by, decidedAt: r.decided_at,
  decisionNote: r.decision_note });

const seen = (ctx: ReqCtx, r: Row): boolean => inScope(
  viewerScope(ctx.tenant!), { id: r.employee_id, managerId: r.manager_id });

/**
 * The records of day justifications this viewer may read: HR and the
 * owner everyone, a manager their team, a person their own.
 */
export async function listDayJustifications(ctx: ReqCtx<unknown,
  { employeeId?: string; from?: string; to?: string;
    status?: DayJustificationStatus }>) {
  const q = ctx.query;
  const rows = await ctx.tx.query<Row>(
    `${SELECT} ORDER BY j.day, j.submitted_at, j.id`, [co(ctx)]);
  return { items: rows.filter((r) => seen(ctx, r) &&
    (q.employeeId === undefined || r.employee_id === q.employeeId) &&
    (q.from === undefined || r.day >= q.from) &&
    (q.to === undefined || r.day <= q.to) &&
    (q.status === undefined || r.status === q.status)).map(view) };
}

/**
 * A person writes the reason for one of their own days; HR may write
 * it for anyone (it is then accepted at once, HR being the decider).
 * Only an accepted record takes the day out of the counts.
 */
export async function submitDayJustification(
  ctx: ReqCtx<DayJustificationCreate>) {
  const b = ctx.body;
  const t = ctx.tenant!;
  const target = b.employeeId ?? t.employeeId;
  if (target === null) throw new ApiError("NO_EMPLOYEE_LINK");
  if (t.role === "employee" && target !== t.employeeId) {
    throw new ApiError("FORBIDDEN");
  }
  await employeeInScope(ctx.tx, co(ctx), t, target);
  if (b.date > dubaiDate(ctx.deps.now())) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { date: ["a day in the future cannot be justified"] });
  }
  // Two submissions for one day queue on the employee row.
  await ctx.tx.query("SELECT 1 FROM employees WHERE company_id = $1 " +
    "AND id = $2 FOR UPDATE", [co(ctx), target]);
  const live = await ctx.tx.query(
    `SELECT 1 FROM day_justifications WHERE company_id = $1 AND
     employee_id = $2 AND day = $3 AND fact_kind = $4 AND
     status <> 'declined'`, [co(ctx), target, b.date, b.factKind]);
  if (live.length > 0) throw new ApiError("JUSTIFICATION_EXISTS");
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  const byHr = t.role === "hr";
  await ctx.tx.query(
    `INSERT INTO day_justifications (id, company_id, employee_id, day,
       fact_kind, reason, status, submitted_by, submitted_by_role,
       submitted_at, decided_by, decided_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [id, co(ctx), target, b.date, b.factKind, b.reason,
      byHr ? "accepted" : "submitted", ctx.user!.id, t.role, at,
      byHr ? ctx.user!.id : null, byHr ? at : null]);
  await auditFor(ctx, "day-justification", "justification.submitted", id,
    { date: b.date, ruleId: b.factKind, employeeId: target,
      status: byHr ? "accepted" : "submitted" });
  return one(ctx, id);
}

async function one(ctx: ReqCtx, id: string): Promise<DayJustification> {
  const [r] = await ctx.tx.query<Row>(`${SELECT} AND j.id = $2`,
    [co(ctx), id]);
  if (r === undefined || !seen(ctx, r)) throw new ApiError("NOT_FOUND");
  return view(r);
}

/** HR accepts or declines; once. HR cannot decide their own day. */
export async function decideDayJustification(ctx: ReqCtx<
  DayJustificationDecision, unknown, { id: string }>) {
  const [r] = await ctx.tx.query<Row>(
    `${SELECT} AND j.id = $2 FOR UPDATE OF j`, [co(ctx), ctx.params.id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  if (r.employee_id === ctx.tenant!.employeeId) {
    throw new ApiError("SOD_VIOLATION");
  }
  if (r.status !== "submitted") throw new ApiError("JUSTIFICATION_DECIDED");
  const status = ctx.body.accept ? "accepted" : "declined";
  await ctx.tx.query(
    `UPDATE day_justifications SET status = $3, decided_by = $4,
       decided_at = $5, decision_note = $6
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), r.id, status, ctx.user!.id,
      ctx.deps.now().toISOString(), ctx.body.note ?? null]);
  await auditFor(ctx, "day-justification", "justification.decided", r.id,
    { date: r.day, ruleId: r.fact_kind, status });
  return one(ctx, r.id);
}
