import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { parsePeriod, statusOf } from "./periods";
import { assertGrant, assertStepUp, type Principal } from "./principal";

export type ExceptionKind = "reopen" | "post";

export interface ExceptionRequest {
  kind: ExceptionKind;
  /** "YYYY-MM" of the locked month. */
  period: string;
  /** The journal id or event ref (post), or the month again (reopen). */
  subjectRef: string;
  reason: string;
  /** Required, no default (spec 3.3). */
  expiresAt: string;
}

const SUBJECT = "lock-exception";

interface Row {
  id: string;
  kind: ExceptionKind;
  period_year: number;
  period_month: number;
  subject_ref: string;
  reason: string;
  expires_at: string;
  requested_by: string;
  status: string;
}

const COLS = `id, kind, period_year, period_month, subject_ref, reason,
  expires_at, requested_by, status`;

async function audit(tx: Db, p: Principal, s: Stamp, action: string,
  r: { id: string; kind: string }): Promise<void> {
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action, entityType: "lock-exception",
    entityId: r.id, data: { exceptionKind: r.kind } });
}

/**
 * Asks to reopen a soft-closed month, or to post one journal or
 * reversal into a locked month. Names what it is for, gives a reason
 * and an expiry. Nothing changes until a second person signs it off.
 */
export async function requestLockException(tx: Db, p: Principal, s: Stamp,
  r: ExceptionRequest): Promise<string> {
  assertGrant(p, r.kind === "reopen" ? "close-period" : "post");
  const { year, month } = parsePeriod(r.period);
  if (r.reason.trim() === "") {
    throw new CodedError("REASON_REQUIRED", "A reason is required");
  }
  if (!(r.expiresAt > s.at)) {
    throw new CodedError("EXCEPTION_EXPIRY",
      "An exception must expire in the future");
  }
  const status = await statusOf(tx, p.companyId, p.entityId, r.period);
  if (r.kind === "reopen" && status !== "soft-closed") {
    throw new CodedError("PERIOD_NOT_REOPENABLE",
      "Only a soft-closed period can be reopened; closed is final",
      { period: r.period });
  }
  if (r.kind === "post" && status === "open") {
    throw new CodedError("PERIOD_NOT_LOCKED",
      "The period is open: post normally", { period: r.period });
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO lock_exceptions (id, company_id, entity_id, kind,
       period_year, period_month, subject_ref, reason, expires_at,
       requested_by, requested_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [id, p.companyId, p.entityId, r.kind, year, month, r.subjectRef,
      r.reason, r.expiresAt, p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "request",
    userId: p.userId, at: s.at, newId: s.newId });
  await audit(tx, p, s, "ledger.lock-exception-requested",
    { id, kind: r.kind });
  return id;
}

async function load(tx: Db, p: Principal, id: string): Promise<Row> {
  const [r] = await tx.query<Row>(
    `SELECT ${COLS} FROM lock_exceptions
     WHERE company_id = $1 AND id = $2 AND entity_id = $3 FOR UPDATE`,
    [p.companyId, id, p.entityId]);
  if (r === undefined) {
    throw new CodedError("EXCEPTION_NOT_FOUND", "No such lock exception");
  }
  return r;
}

/**
 * The second person signs it off: not the requester, holding the
 * close-period grant, in a step-up session, before it expires. A
 * reopen then takes effect at once (the month goes back to open, with
 * the reason on the period) and the exception is used up.
 */
export async function signOffLockException(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertGrant(p, "close-period");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const r = await load(tx, p, id);
  if (r.status !== "requested") {
    throw new CodedError("EXCEPTION_NOT_WAITING",
      "This exception is not waiting for a sign-off");
  }
  if (!(r.expires_at > s.at)) {
    throw new CodedError("EXCEPTION_EXPIRED", "This exception has expired");
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "sign-off",
    userId: p.userId, at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE lock_exceptions SET status = 'signed-off', decided_by = $3,
       decided_at = $4, step_up_checked = true
     WHERE company_id = $1 AND id = $2`, [p.companyId, id, p.userId, s.at]);
  if (r.kind === "reopen") {
    await tx.query(
      `UPDATE ledger_periods SET status = 'open', changed_by = $5,
         changed_at = $6, reason = $7 WHERE company_id = $1
         AND entity_id = $2 AND year = $3 AND month = $4`,
      [p.companyId, p.entityId, r.period_year, r.period_month, p.userId,
        s.at, r.reason]);
    await tx.query(
      `UPDATE lock_exceptions SET status = 'used', used_at = $3
       WHERE company_id = $1 AND id = $2`, [p.companyId, id, s.at]);
  }
  await audit(tx, p, s, "ledger.lock-exception-signed-off", r);
}

export async function declineLockException(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertGrant(p, "close-period");
  const r = await load(tx, p, id);
  if (r.status !== "requested") {
    throw new CodedError("EXCEPTION_NOT_WAITING",
      "This exception is not waiting for a sign-off");
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "decline",
    userId: p.userId, at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE lock_exceptions SET status = 'declined', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, p.userId, s.at]);
  await audit(tx, p, s, "ledger.lock-exception-declined", r);
}

/** A signed-off, unexpired post exception that names this posting. */
export async function findPostException(tx: Db, p: Principal, at: string,
  period: string, subjectRef: string): Promise<string | null> {
  const { year, month } = parsePeriod(period);
  const [r] = await tx.query<{ id: string }>(
    `SELECT id FROM lock_exceptions
     WHERE company_id = $1 AND entity_id = $2 AND kind = 'post'
       AND status = 'signed-off' AND expires_at > $3 AND period_year = $4
       AND period_month = $5 AND subject_ref = $6
     ORDER BY requested_at LIMIT 1`,
    [p.companyId, p.entityId, at, year, month, subjectRef]);
  return r?.id ?? null;
}

/** Marks a post exception used by the journal it allowed. */
export async function useException(tx: Db, p: Principal, s: Stamp,
  id: string, journalId: string): Promise<void> {
  await tx.query(
    `UPDATE lock_exceptions SET status = 'used', used_journal_id = $3,
       used_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, journalId, s.at]);
}
