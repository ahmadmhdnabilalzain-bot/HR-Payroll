import type { Role } from "@payroll/contract";
import { userById } from "../auth/accounts";
import type { Via } from "../auth/session";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { AfterRollback, Enter, ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

const NO_ENTER: Enter = () => {
  throw new Error("an actor context opens no transaction");
};

/** Channel actors write no outside files; refusing keeps rollback safe. */
const NO_UNDO = () => {
  throw new Error("an actor context registers no undo");
};

/** Channel actors have no second transaction after a rollback. */
const NO_AFTER: AfterRollback = () => {
  throw new Error("an actor context writes no record after a rollback");
};

/**
 * A request context for a person acting through a channel (WhatsApp,
 * email-in) or a job, inside the caller's tenant transaction. The
 * session never has MFA, so it can never satisfy an MFA route.
 */
export async function actorCtx<B = unknown>(tx: Db, deps: HandlerDeps,
  companyId: string, userId: string, via: Via, body?: B)
  : Promise<ReqCtx<B>> {
  const user = await userById(tx, userId);
  const [m] = await tx.query<{ role: Role; employee_id: string | null }>(
    `SELECT role, employee_id FROM memberships
     WHERE company_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
    [companyId, userId]);
  if (user === null || m === undefined) {
    throw new ApiError("TENANT_FORBIDDEN");
  }
  return { deps, requestId: deps.newId(), clientIp: "internal",
    address: null, user,
    supportSeatId: null,
    session: { tokenHash: "", userId, mfa: false, via,
      expiresAt: deps.now().toISOString() },
    tenant: { companyId, role: m.role, employeeId: m.employee_id },
    tx, enter: NO_ENTER, onFailure: NO_UNDO, afterRollback: NO_AFTER,
    params: {}, query: {},
    headers: {},
    body: body as B };
}
