import { canMovePeriod } from "@payroll/engine";
import type { CompanyKey } from "../crypto/keyring";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import { assertMayClose } from "./close-gate";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { applyPeriodMove, parsePeriod, statusOf } from "./periods";
import { assertGrant, assertStepUp, type Principal } from "./principal";

export type CloseTarget = "soft-closed" | "closed";

const SUBJECT = "period-close";

export interface CloseRequestRow {
  id: string;
  entity_id: string;
  period_year: number;
  period_month: number;
  target: CloseTarget;
  status: string;
  requested_by: string;
}

const COLS = `id, entity_id, period_year, period_month, target, status,
  requested_by`;

export const periodKey = (r: { period_year: number;
  period_month: number }) =>
  `${String(r.period_year).padStart(4, "0")}-${String(r.period_month)
    .padStart(2, "0")}`;

export async function loadCloseRequest(tx: Db, companyId: string,
  id: string, lock = false): Promise<CloseRequestRow> {
  const [r] = await tx.query<CloseRequestRow>(
    `SELECT ${COLS} FROM period_close_requests
     WHERE company_id = $1 AND id = $2 ${lock ? "FOR UPDATE" : ""}`,
    [companyId, id]);
  if (r === undefined) {
    throw new CodedError("CLOSE_REQUEST_NOT_FOUND", "No such close request");
  }
  return r;
}

/**
 * Step one of a close: a holder of the close-period grant asks to move
 * a month one step. Nothing changes until a different holder approves,
 * in a step-up session (spine subject `period-close`, or directly with
 * `approvePeriodClose`). The move is checked now and again at approval.
 */
export async function requestPeriodClose(tx: Db, p: Principal, s: Stamp,
  key: string, to: CloseTarget, dataKey: CompanyKey): Promise<string> {
  assertGrant(p, "close-period");
  const { year, month } = parsePeriod(key);
  await lockHead(tx, p.companyId, p.entityId);
  const from = await statusOf(tx, p.companyId, p.entityId, key);
  if (!canMovePeriod(from, to)) {
    throw new CodedError("PERIOD_MOVE",
      `A ${from} period cannot become ${to}`, { period: key });
  }
  await assertMayClose(tx, dataKey, p, s.at, key);
  const id = s.newId();
  await tx.query(
    `INSERT INTO period_close_requests (id, company_id, entity_id,
       period_year, period_month, target, requested_by, requested_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, p.companyId, p.entityId, year, month, to, p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "request",
    userId: p.userId, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.period-close-requested",
    entityType: "ledger-entity", entityId: p.entityId,
    data: { ledgerPeriod: key, ledgerStatus: to } });
  return id;
}

/**
 * Step two: another close-period holder, in a step-up session, approves.
 * The move runs here, under the head lock, after the status is read
 * again; the database refuses a move with no approved request.
 */
export async function approvePeriodClose(tx: Db, p: Principal, s: Stamp,
  requestId: string, dataKey: CompanyKey): Promise<void> {
  assertGrant(p, "close-period");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const r = await loadCloseRequest(tx, p.companyId, requestId, true);
  if (r.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this request");
  }
  if (r.status !== "requested") {
    throw new CodedError("CLOSE_NOT_WAITING", "This request is not waiting");
  }
  if (r.requested_by === p.userId) {
    throw new CodedError("SOD_REFUSED",
      "You asked for this close, so you cannot sign it off");
  }
  // The checklist is read again now: it may have changed since the ask.
  await assertMayClose(tx, dataKey, p, s.at, periodKey(r));
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: r.id, action: "sign-off",
    userId: p.userId, at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE period_close_requests SET status = 'approved',
       decided_by = $3, decided_at = $4, step_up_checked = true
     WHERE company_id = $1 AND id = $2`,
    [p.companyId, r.id, p.userId, s.at]);
  await applyPeriodMove(tx, p, s, periodKey(r), r.target, r.id);
}

/**
 * Ends a request that is waiting: the requester withdraws it (it is
 * cancelled), another holder declines it. Neither moves the period.
 */
export async function declinePeriodClose(tx: Db, p: Principal, s: Stamp,
  requestId: string): Promise<void> {
  assertGrant(p, "close-period");
  const r = await loadCloseRequest(tx, p.companyId, requestId, true);
  if (r.status !== "requested") {
    throw new CodedError("CLOSE_NOT_WAITING", "This request is not waiting");
  }
  if (r.requested_by === p.userId) {
    await tx.query(
      `UPDATE period_close_requests SET status = 'cancelled'
       WHERE company_id = $1 AND id = $2`, [p.companyId, r.id]);
    return;
  }
  await tx.query(
    `UPDATE period_close_requests SET status = 'declined',
       decided_by = $3, decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, r.id, p.userId, s.at]);
}
