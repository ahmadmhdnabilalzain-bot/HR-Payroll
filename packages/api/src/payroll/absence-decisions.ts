import type {
  AbsenceDecision,
  AbsenceDecisionInput,
  UnexplainedAbsenceList,
} from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { periodBounds } from "../leave/days";
import { loadRun } from "./pay-runs";
import { inputsOf } from "./run-input";
import { openSnapshot } from "./snapshot";

/**
 * HR's decision on an unexplained absence (LEDGER 24bo, 24bj 8): a
 * scheduled work day with no attendance record and no leave. Insert-only
 * and versioned, audited by decision word only. A decision changes the
 * inputs of the next run made for the month (a draft already made is
 * voided and made again), never an approved run.
 */
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;

interface DecisionRow { employee_id: string; date: string; version: number;
  decision: AbsenceDecision["decision"]; decided_by: string;
  decided_at: string }

export async function listUnexplainedAbsences(ctx: IdCtx)
  : Promise<UnexplainedAbsenceList> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id);
  const stored = await openSnapshot(tx, deps, c, run.id, run.snapshot_enc);
  const { first, last } = periodBounds(stored.period);
  const now = await tx.query<{ employee_id: string; date: string;
    decision: AbsenceDecision["decision"] }>(
    `SELECT DISTINCT ON (employee_id, date) employee_id, date::text AS date,
       decision FROM pay_absence_decisions
     WHERE company_id = $1 AND date BETWEEN $2 AND $3
     ORDER BY employee_id, date, version DESC`, [c, first, last]);
  const by = new Map(now.map((d) => [`${d.employee_id}|${d.date}`,
    d.decision]));
  const items = stored.employees.flatMap((e) =>
    (inputsOf(e).unexplained ?? []).map((date) => ({
      employeeId: e.employeeId, date,
      decision: by.get(`${e.employeeId}|${date}`) ?? null })));
  return { items };
}

export async function decideAbsence(ctx: ReqCtx<AbsenceDecisionInput>)
  : Promise<AbsenceDecision> {
  const { tx, body } = ctx;
  const c = ctx.tenant!.companyId;
  const [e] = await tx.query<{ joining_date: string;
    last_working_date: string | null }>(
    `SELECT joining_date::text AS joining_date,
       last_working_date::text AS last_working_date FROM employees
     WHERE company_id = $1 AND id = $2 FOR UPDATE`, [c, body.employeeId]);
  if (e === undefined) throw new ApiError("NOT_FOUND");
  if (body.date < e.joining_date || (e.last_working_date !== null &&
    body.date > e.last_working_date)) {
    throw new ApiError("VALIDATION_FAILED", "the date is outside the " +
      "person's service", { missing: ["date"] });
  }
  const [v] = await tx.query<{ next: number }>(
    `SELECT coalesce(max(version), 0) + 1 AS next FROM pay_absence_decisions
     WHERE company_id = $1 AND employee_id = $2 AND date = $3`,
    [c, body.employeeId, body.date]);
  const at = ctx.deps.now().toISOString();
  await tx.query(
    `INSERT INTO pay_absence_decisions (company_id, employee_id, date,
       version, decision, decided_by, decided_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [c, body.employeeId, body.date, v!.next, body.decision, ctx.user!.id,
      at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-absence.decided", entityType: "employee",
    entityId: body.employeeId, data: { absenceDecision: body.decision,
      version: v!.next } });
  const row: DecisionRow = { employee_id: body.employeeId,
    date: body.date, version: v!.next, decision: body.decision,
    decided_by: ctx.user!.id, decided_at: at };
  return { employeeId: row.employee_id, date: row.date,
    decision: row.decision, version: row.version,
    decidedBy: row.decided_by, decidedAt: row.decided_at };
}
