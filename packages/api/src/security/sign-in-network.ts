import { membershipsOf } from "../auth/accounts";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import type { ApiError } from "../http/errors";
import { ipRefusalFor } from "./ip-store";

/**
 * The sign-in network check, run at every point a session is created
 * (password sign-in, SSO completion, accepting an invite). It runs after
 * the credentials were accepted, so a wrong password is answered exactly
 * as before and the list is never an account-existence oracle.
 *
 * A session is refused only when every company the person belongs to
 * has its list on and does not allow the address (an unreadable address
 * counts as not allowed). A person in several companies still signs in
 * and reaches the companies whose lists allow them: those companies'
 * data stays refused by the per-request gate in context.ts.
 *
 * Each company is read in its own transaction, which commits the
 * refusal's audit row (at most one per person and address per hour) before
 * the error is returned. The caller throws the error, so no session exists.
 * Returns null when the sign-in may go on.
 */
export async function signInNetworkGate(enter: Enter, deps: HandlerDeps,
  userId: string, address: string | null): Promise<ApiError | null> {
  const memberships = await enter({ companyId: null, userId },
    (tx) => membershipsOf(tx, userId));
  let refusal: ApiError | null = null;
  for (const { companyId } of memberships) {
    const who = { companyId, userId };
    const out = await enter(who, (tx) =>
      ipRefusalFor(tx, deps, who, address));
    if (out === null) return null;
    refusal ??= out;
  }
  return refusal;
}
