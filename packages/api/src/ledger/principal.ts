import type { FinanceGrant } from "@payroll/contract";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/**
 * Who is acting on one entity, as the ledger needs to know: the grants
 * they hold there now (active, not expired), whether they are a company
 * owner, whether the principal is the posting worker, and whether this
 * session has stepped up (MFA). Built once per call from the database
 * and the clock; the entry points only read it.
 */
export interface Principal {
  companyId: string;
  entityId: string;
  userId: string;
  mfa: boolean;
  grants: ReadonlySet<FinanceGrant>;
  isOwner: boolean;
  /** A service user (`users.kind = 'service'`): the posting worker. */
  isService: boolean;
}

export interface PrincipalInput {
  companyId: string;
  entityId: string;
  userId: string;
  /** Does this session carry a step-up (MFA) check? */
  mfa: boolean;
  /** The application clock, ISO 8601. */
  now: string;
}

export async function loadPrincipal(tx: Db, i: PrincipalInput)
  : Promise<Principal> {
  const [who] = await tx.query<{ role: string | null; kind: string }>(
    `SELECT u.kind, (SELECT m.role FROM memberships m
       WHERE m.company_id = $1 AND m.user_id = u.id) AS role
     FROM users u WHERE u.id = $2`, [i.companyId, i.userId]);
  const rows = await tx.query<{ grant_name: FinanceGrant }>(
    `SELECT grant_name FROM finance_grants
     WHERE company_id = $1 AND entity_id = $2 AND user_id = $3
       AND status = 'active' AND expires_at > $4`,
    [i.companyId, i.entityId, i.userId, i.now]);
  return { companyId: i.companyId, entityId: i.entityId, userId: i.userId,
    mfa: i.mfa, grants: new Set(rows.map((r) => r.grant_name)),
    isOwner: who?.role === "owner",
    // The posting worker is a service user of this company.
    isService: who?.kind === "service" && who.role !== null };
}

/** The principal must hold the grant on this entity now. */
export function assertGrant(p: Principal, grant: FinanceGrant): void {
  if (!p.grants.has(grant)) {
    throw new CodedError("GRANT_REQUIRED",
      `This needs the ${grant} grant on this entity`, { grant });
  }
}

/**
 * The step-up hook: posting by hand, reopening a period, signing off a
 * lock exception or a grant all need a session that has passed MFA
 * (the same flag the pay run reads). The HTTP layer maps this code to
 * its MFA_REQUIRED response.
 */
export function assertStepUp(p: Principal): void {
  if (!p.mfa) {
    throw new CodedError("MFA_REQUIRED",
      "This needs a step-up (MFA) session");
  }
}

/** Only a company owner may propose or sign off a grant. */
export function assertOwner(p: Principal): void {
  if (!p.isOwner) {
    throw new CodedError("OWNER_REQUIRED",
      "Only a company owner may give or take away finance grants");
  }
}
