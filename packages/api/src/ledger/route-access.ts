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
  const p = await loadPrincipal(ctx.tx, { companyId, entityId,
    userId: ctx.user!.id, ...stepUpOf(ctx),
    now: ctx.deps.now().toISOString() });
  return ctx.supportSeatId === null ? p : withoutPayGrant(p);
}

/**
 * Pay is never granted to a request made under a support seat, whatever
 * the holder's role: the pay grant is taken away before any report reads.
 */
export function withoutPayGrant(p: Principal): Principal {
  const grants = new Set([...p.grants].filter((g) => g !== "view-pay-cost"));
  return { ...p, grants };
}

/** Any finance grant on the entity, or an owner: may read its books. */
export function assertReader(p: Principal): void {
  if (!p.isOwner && p.grants.size === 0) {
    throw new CodedError("GRANT_REQUIRED",
      "This needs a finance grant on this entity");
  }
}
