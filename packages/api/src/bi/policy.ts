import type { ReqCtx } from "../http/context";
import type { TokenPolicy } from "./handlers";

interface Role { role: string }

/**
 * The creator's seat, read from the key's own record and membership.
 * The dataset allow-list is held outside this module (it needs a
 * stored column); until it is wired the answer is none: default deny.
 */
export function dbPolicy(allowed: (ctx: ReqCtx) => Promise<readonly string[]>
  = async () => []): TokenPolicy {
  return { allowed,
    async creatorRole(ctx) {
      const [r] = await ctx.tx.query<Role>(
        `SELECT m.role FROM api_keys k JOIN memberships m
           ON m.company_id = k.company_id AND m.user_id = k.created_by
          AND m.revoked_at IS NULL
         WHERE k.company_id = $1 AND k.service_user_id = $2`,
        [ctx.tenant!.companyId, ctx.user!.id]);
      return r?.role ?? null;
    } };
}
