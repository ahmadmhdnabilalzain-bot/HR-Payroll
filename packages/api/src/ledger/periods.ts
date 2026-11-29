import {
  PLACEMENT_HORIZON_MONTHS,
  canMovePeriod,
  nextPeriod,
  type PeriodStatus,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import type { Principal } from "./principal";

const KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

export const parsePeriod = (key: string): { year: number; month: number } => {
  if (!KEY.test(key)) {
    throw new CodedError("INVALID_PERIOD", "A period is YYYY-MM",
      { value: key });
  }
  return { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)) };
};

const keyOf = (year: number, month: number) =>
  `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;

/**
 * The status of each month from `fromKey` for the placement horizon.
 * A month with no row is open: that is the one default, stated here.
 */
export async function statusLookup(tx: Db, companyId: string,
  entityId: string, fromKey: string)
  : Promise<(period: string) => PeriodStatus> {
  let last = fromKey;
  for (let i = 0; i < PLACEMENT_HORIZON_MONTHS; i += 1) {
    last = nextPeriod(last);
  }
  const rows = await tx.query<{ year: number; month: number;
    status: PeriodStatus }>(
    `SELECT year, month, status FROM ledger_periods
     WHERE company_id = $1 AND entity_id = $2
       AND year * 12 + month BETWEEN $3 AND $4`,
    [companyId, entityId,
      Number(fromKey.slice(0, 4)) * 12 + Number(fromKey.slice(5, 7)),
      Number(last.slice(0, 4)) * 12 + Number(last.slice(5, 7))]);
  const map = new Map(rows.map((r) => [keyOf(r.year, r.month), r.status]));
  return (period) => map.get(period) ?? "open";
}

export async function statusOf(tx: Db, companyId: string, entityId: string,
  key: string): Promise<PeriodStatus> {
  return (await statusLookup(tx, companyId, entityId, key))(key);
}

/**
 * Moves a month one step: open to soft-closed, soft-closed to closed
 * (final). Only `period-close.ts` calls this, from an approved request
 * made by one person and approved by another in a step-up session; the
 * database refuses any other move. Going back from soft-closed is a
 * reopen: a signed-off lock exception, not this function.
 */
export async function applyPeriodMove(tx: Db, p: Principal, s: Stamp,
  key: string, to: "soft-closed" | "closed", requestId: string)
  : Promise<void> {
  const { year, month } = parsePeriod(key);
  await lockHead(tx, p.companyId, p.entityId);
  const from = await statusOf(tx, p.companyId, p.entityId, key);
  if (!canMovePeriod(from, to)) {
    throw new CodedError("PERIOD_MOVE",
      `A ${from} period cannot become ${to}`, { period: key });
  }
  const [row] = await tx.query(
    `SELECT 1 FROM ledger_periods WHERE company_id = $1
       AND entity_id = $2 AND year = $3 AND month = $4`,
    [p.companyId, p.entityId, year, month]);
  if (row === undefined) {
    await tx.query(
      `INSERT INTO ledger_periods (company_id, entity_id, year, month,
         status, changed_by, changed_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [p.companyId, p.entityId, year, month, to, p.userId, s.at]);
  } else {
    await tx.query(
      `UPDATE ledger_periods SET status = $5, changed_by = $6,
         changed_at = $7 WHERE company_id = $1 AND entity_id = $2
         AND year = $3 AND month = $4`,
      [p.companyId, p.entityId, year, month, to, p.userId, s.at]);
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: "period-close", subjectId: requestId, action: "close",
    userId: p.userId, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.period-changed",
    entityType: "ledger-entity", entityId: p.entityId,
    data: { ledgerPeriod: key, ledgerStatus: to } });
}
