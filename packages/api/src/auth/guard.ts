import type { Role, RouteDef } from "@payroll/contract";
import type { Db } from "../db/db";
import { withTenant } from "../db/tenant";
import type { AppDeps } from "../deps";
import { DEFAULT_MFA_RECENT_MINUTES } from "../config-ops";
import { ApiError } from "../http/errors";
import { userById, type UserRow } from "./accounts";
import { findSession, type Session } from "./session";

export interface Authed {
  user: UserRow;
  session: Session;
}

export interface Tenant {
  companyId: string;
  role: Role;
  employeeId: string | null;
  /** Set for API key callers: what the key may see (Task 9). */
  apiScopes?: readonly string[];
}

const BEARER = /^Bearer ([A-Za-z0-9_-]{16,200})$/;

/** A live session and its user, else 401 UNAUTHENTICATED. */
export async function authenticate(
  deps: AppDeps,
  header: string | undefined,
): Promise<Authed> {
  const token = BEARER.exec(header ?? "")?.[1];
  if (token === undefined) throw new ApiError("UNAUTHENTICATED");
  const found = await withTenant(deps.db, { companyId: null,
    userId: null }, async (tx) => {
    const session = await findSession(tx, token, deps.now());
    if (session === null) return null;
    const user = await userById(tx, session.userId);
    return user === null ? null : { user, session };
  });
  if (found === null) throw new ApiError("UNAUTHENTICATED");
  return found;
}

/**
 * The caller's membership in `companyId`, read in the request's own
 * tenant transaction (so the check and the handler see one snapshot).
 * A revoked membership (Plan 8 exit) counts as none: 403, at once,
 * even for a session that is still valid.
 */
export async function resolveTenant(
  tx: Db,
  auth: Authed,
  companyId: string,
): Promise<Tenant> {
  const [m] = await tx.query<{ role: Role; employee_id: string | null }>(
    `SELECT role, employee_id FROM memberships
     WHERE company_id = $1 AND user_id = $2 AND revoked_at IS NULL`,
    [companyId, auth.user.id]);
  if (m === undefined) throw new ApiError("TENANT_FORBIDDEN");
  return { companyId, role: m.role, employeeId: m.employee_id };
}

/**
 * A signed-in person who has an authenticator set up but has not
 * passed a code check on this session (a password-only sign-in, or an
 * SSO or invite sign-in without a code). Such a session is limited: it
 * may only reach the routes in `PENDING_SECOND_STEP_ROUTES`. The rule
 * is server-side and the same for every way a session is made.
 */
export function secondStepPending(auth: Authed): boolean {
  return auth.user.mfa_enrolled === true && !auth.session.mfa;
}

/**
 * The signed-in (non-company) routes a limited session may call: end
 * the session, read who it is, and complete the second step. Every
 * company route, and every other signed-in route, is refused until the
 * second step is done.
 */
export const PENDING_SECOND_STEP_ROUTES: ReadonlySet<string> = new Set([
  "logout", "getMe", "stepUpMfa", "recoverMfa",
]);

/** Refuses a limited session on a route that is not on the list. */
export function checkSecondStep(def: RouteDef, auth: Authed): void {
  if (!secondStepPending(auth)) return;
  if (def.auth === "user" && PENDING_SECOND_STEP_ROUTES.has(def.id)) return;
  throw new ApiError("MFA_REQUIRED");
}

export function checkRole(def: RouteDef, tenant: Tenant): void {
  if (!def.roles.includes(tenant.role)) throw new ApiError("FORBIDDEN");
}

export function checkMfa(def: RouteDef, auth: Authed, now: Date,
  recentMinutes: number = DEFAULT_MFA_RECENT_MINUTES): void {
  if (!def.mfa) return;
  if (!auth.session.mfa) {
    throw new ApiError(auth.user.mfa_enrolled ? "MFA_REQUIRED"
      : "MFA_ENROLMENT_REQUIRED");
  }
  if (!def.recentMfa) return;
  checkRecentMfa(auth, now, recentMinutes);
}

/**
 * True when the session passed a code check no more than
 * `recentMinutes` ago. For handlers that decide for themselves whether
 * a step needs a fresh code (the finance step-ups, approval decisions).
 */
export function hasRecentMfa(session: { mfa: boolean;
  mfaAt?: string | null } | null, now: Date,
recentMinutes: number = DEFAULT_MFA_RECENT_MINUTES): boolean {
  if (session === null || !session.mfa) return false;
  const at = session.mfaAt === undefined || session.mfaAt === null
    ? NaN : Date.parse(session.mfaAt);
  return now.getTime() - at <= recentMinutes * 60_000;
}

/**
 * The session passed a code check no more than `recentMinutes` ago.
 * A session with no recorded code time (an older row) is not recent.
 */
export function checkRecentMfa(auth: Authed, now: Date,
  recentMinutes: number = DEFAULT_MFA_RECENT_MINUTES): void {
  const at = auth.session.mfaAt === undefined || auth.session.mfaAt === null
    ? NaN : Date.parse(auth.session.mfaAt);
  if (!(now.getTime() - at <= recentMinutes * 60_000)) {
    throw new ApiError("MFA_RECENT_REQUIRED");
  }
}
