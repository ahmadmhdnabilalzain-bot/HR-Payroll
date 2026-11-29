import type { FinanceGrant } from "@payroll/contract";
import type { GrantHolders } from "../approvals/subjects";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import { assertOwner, assertStepUp, type Principal } from "./principal";

/** The clock and id source for one call. */
export interface Stamp {
  at: string;
  newId: () => string;
}

export interface GrantProposal {
  userId: string;
  grant: FinanceGrant;
  /** Required: a grant always ends. */
  expiresAt: string;
}

const SUBJECT = "finance-grant";

interface GrantRow {
  id: string;
  entity_id: string;
  user_id: string;
  grant_name: FinanceGrant;
  status: string;
  expires_at: string;
  proposed_by: string;
}

async function load(tx: Db, p: Principal, id: string): Promise<GrantRow> {
  const [g] = await tx.query<GrantRow>(
    `SELECT id, entity_id, user_id, grant_name, status, expires_at,
       proposed_by FROM finance_grants
     WHERE company_id = $1 AND id = $2 AND entity_id = $3 FOR UPDATE`,
    [p.companyId, id, p.entityId]);
  if (g === undefined) throw new CodedError("GRANT_NOT_FOUND", "No such grant");
  return g;
}

async function audit(tx: Db, p: Principal, s: Stamp, action: string,
  g: { id: string; grant_name: string }): Promise<void> {
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action, entityType: "finance-grant",
    entityId: g.id, data: { grantName: g.grant_name } });
}

/**
 * Step one of a grant: an owner proposes that a member holds a finance
 * grant on this entity until a date. Nothing is granted yet.
 */
export async function proposeGrant(tx: Db, p: Principal, s: Stamp,
  g: GrantProposal): Promise<string> {
  assertOwner(p);
  if (g.userId === p.userId) {
    throw new CodedError("GRANT_TO_SELF",
      "You cannot give a grant to yourself");
  }
  if (!(g.expiresAt > s.at)) {
    throw new CodedError("GRANT_EXPIRY", "A grant must end in the future");
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
       grant_name, expires_at, proposed_by, proposed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, p.companyId, p.entityId, g.userId, g.grant, g.expiresAt,
      p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "request",
    userId: p.userId, at: s.at, newId: s.newId });
  await audit(tx, p, s, "ledger.grant-proposed",
    { id, grant_name: g.grant });
  return id;
}

/**
 * Step two: a second owner, who is neither the proposer nor the
 * grantee, signs it off in a step-up session. Only then does it count.
 */
export async function signOffGrant(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertOwner(p);
  assertStepUp(p);
  const g = await load(tx, p, id);
  if (g.status !== "proposed") {
    throw new CodedError("GRANT_NOT_WAITING", "This grant is not waiting");
  }
  if (g.user_id === p.userId) {
    throw new CodedError("SOD_REFUSED",
      "The person who receives a grant cannot sign it off");
  }
  if (!(g.expires_at > s.at)) {
    throw new CodedError("GRANT_EXPIRY", "This grant has already ended");
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "sign-off",
    userId: p.userId, at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE finance_grants SET status = 'active', decided_by = $3,
       decided_at = $4, step_up_checked = true
     WHERE company_id = $1 AND id = $2`, [p.companyId, id, p.userId, s.at]);
  await audit(tx, p, s, "ledger.grant-signed-off", g);
}

/** A second owner declines a proposal (the proposer withdraws instead). */
export async function declineGrant(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertOwner(p);
  const g = await load(tx, p, id);
  if (g.status !== "proposed") {
    throw new CodedError("GRANT_NOT_WAITING", "This grant is not waiting");
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "decline",
    userId: p.userId, at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE finance_grants SET status = 'declined', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, p.userId, s.at]);
  await audit(tx, p, s, "ledger.grant-declined", g);
}

/** Takes a grant away (or withdraws a proposal). One owner may; it only narrows. */
export async function revokeGrant(tx: Db, p: Principal, s: Stamp,
  id: string): Promise<void> {
  assertOwner(p);
  const g = await load(tx, p, id);
  if (g.status !== "proposed" && g.status !== "active") {
    throw new CodedError("GRANT_NOT_LIVE", "This grant is already over");
  }
  await tx.query(
    `UPDATE finance_grants SET status = 'revoked', revoked_by = $3,
       revoked_at = $4 WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "revoke",
    userId: p.userId, at: s.at, newId: s.newId });
  await audit(tx, p, s, "ledger.grant-revoked", g);
}

/**
 * The approval spine's resolver (`deps.grantHolders`) for one entity:
 * who holds a grant there now. The entity is explicit on purpose; the
 * spine's signature has none, so a subject handler for a finance
 * subject builds the resolver for its own entity. `now` is the
 * application clock.
 */
export function grantHoldersFor(entityId: string, now: () => string)
  : GrantHolders {
  return async (tx, companyId, grant) => {
    const rows = await tx.query<{ user_id: string }>(
      `SELECT DISTINCT user_id FROM finance_grants
       WHERE company_id = $1 AND entity_id = $2 AND grant_name = $3
         AND status = 'active' AND expires_at > $4`,
      [companyId, entityId, grant, now()]);
    return rows.map((r) => r.user_id);
  };
}
