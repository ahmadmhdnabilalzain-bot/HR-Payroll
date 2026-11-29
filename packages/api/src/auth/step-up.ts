import type { ReqCtx } from "../http/context";
import { hasRecentMfa } from "./guard";

/**
 * The step-up facts of a request, for the finance principal and the
 * approval decision: `mfa` is true only when a code passed within the
 * recent window (MFA_RECENT_MINUTES); `mfaStale` marks a code that
 * passed, but too long ago, so the answer can ask for a new one.
 */
export function stepUpOf(ctx: ReqCtx): { mfa: boolean; mfaStale: boolean } {
  const mfa = hasRecentMfa(ctx.session, ctx.deps.now(),
    ctx.deps.mfaRecentMinutes);
  return { mfa, mfaStale: !mfa && ctx.session?.mfa === true };
}
