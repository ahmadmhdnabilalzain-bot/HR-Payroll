import { randomBytes } from "node:crypto";
import { insertMembership } from "../auth/accounts";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import { assertOwner, type Principal } from "./principal";

/** The company's pinned posting worker, or null before it is set up. */
export async function pinnedWorker(tx: Db, companyId: string)
  : Promise<string | null> {
  const [r] = await tx.query<{ user_id: string }>(
    `SELECT user_id FROM finance_posting_workers WHERE company_id = $1`,
    [companyId]);
  return r?.user_id ?? null;
}

/**
 * Makes the company's posting worker once: a service user with no
 * password and no key, a membership, and the pin. An owner does it;
 * nobody can change it afterwards (the table takes inserts only), and
 * an API key's user can never be pinned (the database refuses). Called
 * again it returns the pinned user, so setup can repeat.
 */
export async function ensurePostingWorker(tx: Db, p: Principal, s: Stamp)
  : Promise<string> {
  assertOwner(p);
  const have = await pinnedWorker(tx, p.companyId);
  if (have !== null) return have;
  const id = s.newId();
  await tx.query(
    `INSERT INTO users (id, email, display_name, password_hash, created_at,
       kind) VALUES ($1, $2, 'Posting worker', NULL, $3, 'service')`,
    [id, `posting-worker-${randomBytes(6).toString("hex")}@service.invalid`,
      s.at]);
  await insertMembership(tx, { companyId: p.companyId, userId: id,
    role: "hr", employeeId: null, at: s.at });
  await tx.query(
    `INSERT INTO finance_posting_workers (company_id, user_id, set_by,
       set_at) VALUES ($1, $2, $3, $4)`,
    [p.companyId, id, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.posting-worker-pinned",
    entityType: "ledger", entityId: null, data: {} });
  return id;
}
