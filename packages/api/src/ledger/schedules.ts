import {
  checkSchedule,
  type Schedule,
  type ScheduleClass,
  type ScheduleKind,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { assertGrant, type Principal } from "./principal";

/**
 * Prepaid and accrued expense schedules (slice E). A schedule is
 * prepared by one person and signed off by another before it posts;
 * its terms never change afterwards (a new one replaces it).
 */
export interface ScheduleIn {
  kind: ScheduleKind;
  klass: ScheduleClass;
  amount: bigint;
  startPeriod: string;
  months: number;
  description: string;
}

interface Row {
  id: string;
  kind: ScheduleKind;
  klass: ScheduleClass;
  amount: bigint;
  start_period: string;
  months: number;
  status: string;
}

const COLS = "id, kind, klass, amount, start_period, months, status";

const scheduleOf = (r: Row): Schedule => ({ id: r.id, kind: r.kind,
  klass: r.klass, amount: BigInt(r.amount), startPeriod: r.start_period,
  months: r.months });

/** Step one: a holder of prepare writes the schedule down. */
export async function prepareSchedule(tx: Db, p: Principal, s: Stamp,
  i: ScheduleIn): Promise<string> {
  assertGrant(p, "prepare");
  checkSchedule({ id: "new", ...i });
  if (i.description.trim().length === 0 || i.description.length > 120) {
    throw new CodedError("SCHEDULE_SHAPE",
      "A schedule needs a short description");
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO expense_schedules (id, company_id, entity_id, kind, klass,
       amount, start_period, months, description, prepared_by,
       prepared_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [id, p.companyId, p.entityId, i.kind, i.klass, i.amount, i.startPeriod,
      i.months, i.description.trim(), p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.schedule-prepared",
    entityType: "expense-schedule", entityId: id, data: {} });
  return id;
}

/** Step two: a different holder of approve signs it off, or declines. */
export async function decideSchedule(tx: Db, p: Principal, s: Stamp,
  id: string, decision: "sign-off" | "decline"): Promise<void> {
  assertGrant(p, "approve");
  await lockHead(tx, p.companyId, p.entityId);
  const [r] = await tx.query<{ status: string; prepared_by: string }>(
    `SELECT status, prepared_by FROM expense_schedules
     WHERE company_id = $1 AND entity_id = $2 AND id = $3 FOR UPDATE`,
    [p.companyId, p.entityId, id]);
  if (r === undefined) {
    throw new CodedError("SCHEDULE_NOT_FOUND", "No such schedule");
  }
  if (r.status !== "prepared") {
    throw new CodedError("SCHEDULE_NOT_WAITING",
      "This schedule is not waiting for a decision");
  }
  if (r.prepared_by === p.userId) {
    throw new CodedError("SOD_REFUSED",
      "You prepared this schedule, so you cannot decide it");
  }
  await tx.query(
    `UPDATE expense_schedules SET status = $4, decided_by = $5,
       decided_at = $6 WHERE company_id = $1 AND entity_id = $2
       AND id = $3`, [p.companyId, p.entityId, id,
      decision === "sign-off" ? "active" : "cancelled", p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: decision === "sign-off"
      ? "ledger.schedule-signed-off" : "ledger.schedule-declined",
    entityType: "expense-schedule", entityId: id, data: {} });
}

/** The signed-off schedules of the entity, in id order. */
export async function activeSchedules(tx: Db, companyId: string,
  entityId: string): Promise<Schedule[]> {
  const rows = await tx.query<Row>(
    `SELECT ${COLS} FROM expense_schedules
     WHERE company_id = $1 AND entity_id = $2 AND status = 'active'
     ORDER BY id`, [companyId, entityId]);
  return rows.map(scheduleOf);
}

/** Which of these schedules already posted this month. */
export async function postedIn(tx: Db, companyId: string, entityId: string,
  period: string): Promise<Set<string>> {
  const rows = await tx.query<{ schedule_id: string }>(
    `SELECT schedule_id FROM schedule_postings
     WHERE company_id = $1 AND entity_id = $2 AND period_year = $3
       AND period_month = $4`, [companyId, entityId,
      Number(period.slice(0, 4)), Number(period.slice(5, 7))]);
  return new Set(rows.map((r) => r.schedule_id));
}
