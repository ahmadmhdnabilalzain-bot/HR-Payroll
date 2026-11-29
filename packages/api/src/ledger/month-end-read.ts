import {
  MONTH_END_STATUS_WORDS,
  SCHEDULE_STATUS_WORDS,
  type ExpenseScheduleView,
  type MonthEndRunView,
  type MonthEndStatus,
} from "@payroll/contract";
import { formatLedgerMoney, ledgerFils } from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { payrollEntity } from "./payroll-events";
import type { Principal } from "./principal";

/** Fils (signed) to the ledger wire text; exact, never through float. */
export const signedWire = (f: bigint): string =>
  formatLedgerMoney(ledgerFils(f));

/**
 * The month end is one entity's: the people are read company-wide (an
 * employee has no entity yet), so a company with more than one active
 * entity would accrue everyone in each. Until an employee carries an
 * entity the month end runs only on the company's one active entity,
 * the same rule the pay stream follows (`payrollEntity`).
 */
export async function assertMonthEndEntity(tx: Db, p: Principal)
  : Promise<void> {
  const only = await payrollEntity(tx, p.companyId);
  if (only !== p.entityId) {
    throw new CodedError("MONTH_END_ENTITY_SCOPE",
      "The month end runs only where the company has one active entity");
  }
}

/**
 * The annual leave type whose balance the leave provision uses: the
 * one leave type with the payroll kind `annual`. None means no leave
 * provision (there is no annual leave to owe); several is refused,
 * because choosing one would be a guess about money.
 */
export async function annualLeaveType(tx: Db, companyId: string)
  : Promise<string | null> {
  const rows = await tx.query<{ leave_type_id: string }>(
    `SELECT leave_type_id FROM leave_policies
     WHERE company_id = $1 AND payroll_kind = 'annual'
     ORDER BY leave_type_id`, [companyId]);
  if (rows.length > 1) {
    throw new CodedError("MONTH_END_LEAVE_TYPE",
      "More than one leave type is marked as annual leave");
  }
  return rows[0]?.leave_type_id ?? null;
}

export interface RunRow {
  id: string;
  entity_id: string;
  period_year: number;
  period_month: number;
  method: MonthEndRunView["method"];
  supplied_gratuity: bigint | null;
  gratuity_opening: bigint;
  gratuity_closing: bigint;
  leave_opening: bigint;
  leave_closing: bigint;
  adjustment_closing: bigint;
  plan_hash: string;
  status: MonthEndStatus;
  prepared_by: string;
  prepared_at: string;
  decided_by: string | null;
  decided_at: string | null;
  booked_by: string | null;
  booked_at: string | null;
}

const RUN_COLS = `id, entity_id, period_year, period_month, method,
  supplied_gratuity, gratuity_opening, gratuity_closing, leave_opening,
  leave_closing, adjustment_closing, plan_hash, status, prepared_by,
  prepared_at, decided_by, decided_at, booked_by, booked_at`;

export async function listRunRows(tx: Db, companyId: string,
  entityId: string): Promise<RunRow[]> {
  return tx.query<RunRow>(
    `SELECT ${RUN_COLS} FROM month_end_runs WHERE company_id = $1
       AND entity_id = $2
     ORDER BY period_year DESC, period_month DESC, prepared_at DESC, id
     LIMIT 200`, [companyId, entityId]);
}

/** The run by id, in this company; 404 when it is not here. */
export async function loadRunRow(tx: Db, companyId: string, id: string)
  : Promise<RunRow> {
  const [r] = await tx.query<RunRow>(
    `SELECT ${RUN_COLS} FROM month_end_runs WHERE company_id = $1
       AND id = $2`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

export const periodOf = (r: Pick<RunRow, "period_year" | "period_month">) =>
  `${r.period_year}-${String(r.period_month).padStart(2, "0")}`;

/**
 * A run as the reader may see it. Balances and the adjustment rest on
 * pay: a reader without view-pay-cost gets `masked` and null for each,
 * and no figure from which one could be got back.
 */
export function runView(r: RunRow, p: Principal): MonthEndRunView {
  const see = p.grants.has("view-pay-cost");
  const pair = (g: bigint, l: bigint) => see
    ? { gratuity: signedWire(BigInt(g)), leave: signedWire(BigInt(l)) }
    : null;
  return { id: r.id, entityId: r.entity_id, period: periodOf(r),
    method: r.method, status: r.status,
    statusWord: MONTH_END_STATUS_WORDS[r.status], planHash: r.plan_hash,
    masked: !see, opening: pair(r.gratuity_opening, r.leave_opening),
    closing: pair(r.gratuity_closing, r.leave_closing),
    adjustment: see ? signedWire(BigInt(r.adjustment_closing)) : null,
    preparedBy: r.prepared_by, preparedAt: r.prepared_at,
    decidedBy: r.decided_by, decidedAt: r.decided_at,
    bookedBy: r.booked_by, bookedAt: r.booked_at };
}

interface ScheduleRow {
  id: string;
  entity_id: string;
  kind: ExpenseScheduleView["kind"];
  klass: ExpenseScheduleView["klass"];
  amount: bigint;
  start_period: string;
  months: number;
  description: string;
  status: ExpenseScheduleView["status"];
  prepared_by: string;
  prepared_at: string;
  decided_by: string | null;
  decided_at: string | null;
}

const SCHEDULE_COLS = `id, entity_id, kind, klass, amount, start_period,
  months, description, status, prepared_by, prepared_at, decided_by,
  decided_at`;

export const scheduleView = (r: ScheduleRow): ExpenseScheduleView => ({
  id: r.id, entityId: r.entity_id, kind: r.kind, klass: r.klass,
  amount: signedWire(BigInt(r.amount)), startPeriod: r.start_period,
  months: r.months, description: r.description, status: r.status,
  statusWord: SCHEDULE_STATUS_WORDS[r.status], preparedBy: r.prepared_by,
  preparedAt: r.prepared_at, decidedBy: r.decided_by,
  decidedAt: r.decided_at });

export async function listScheduleRows(tx: Db, companyId: string,
  entityId: string): Promise<ScheduleRow[]> {
  return tx.query<ScheduleRow>(
    `SELECT ${SCHEDULE_COLS} FROM expense_schedules WHERE company_id = $1
       AND entity_id = $2 ORDER BY prepared_at DESC, id LIMIT 200`,
    [companyId, entityId]);
}

export async function loadScheduleRow(tx: Db, companyId: string,
  id: string): Promise<ScheduleRow> {
  const [r] = await tx.query<ScheduleRow>(
    `SELECT ${SCHEDULE_COLS} FROM expense_schedules WHERE company_id = $1
       AND id = $2`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}
