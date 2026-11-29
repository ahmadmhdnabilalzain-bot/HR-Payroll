import { CodedError } from "../coded-error";
import type { ReqCtx } from "../http/context";
import { stepUpOf } from "../auth/step-up";
import { ApiError } from "../http/errors";
import { loadPrincipal, type Principal } from "./principal";

/**
 * The caller on one entity of this company, as the ledger routes need
 * them (404 for another company's entity). Shared by the journal
 * routes and the report routes.
 */
export async function principalFor(ctx: ReqCtx, entityId: string)
  : Promise<Principal> {
  const companyId = ctx.tenant!.companyId;
  const [e] = await ctx.tx.query(
    `SELECT 1 FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [companyId, entityId]);
  if (e === undefined) throw new ApiError("NOT_FOUND");
  return loadPrincipal(ctx.tx, { companyId, entityId,
    userId: ctx.user!.id, ...stepUpOf(ctx),
    now: ctx.deps.now().toISOString() });
}

/** Any finance grant on the entity, or an owner: may read its books. */
export function assertReader(p: Principal): void {
  if (!p.isOwner && p.grants.size === 0) {
    throw new CodedError("GRANT_REQUIRED",
      "This needs a finance grant on this entity");
  }
}
