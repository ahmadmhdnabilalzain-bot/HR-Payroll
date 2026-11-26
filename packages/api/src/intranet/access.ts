import type { Audience } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { inAudience } from "../library/audience";
import { memberOf } from "../library/view";
import { assistAudit } from "../assist/audit";
import type { AuditData } from "../audit/audit";
import { checkMarkup } from "./markup";

/** Owner and hr manage the intranet and see drafts and audiences. */
export const isEditor = (ctx: ReqCtx) =>
  ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";

/**
 * A published item inside the caller's audience, or an editor; every
 * other caller gets 404 (never 403), drafts included.
 */
export async function canSee(ctx: ReqCtx, status: string,
  audience: Audience): Promise<boolean> {
  if (isEditor(ctx)) return true;
  if (status !== "published") return false;
  return inAudience(audience, await memberOf(ctx));
}

export async function mustSee(ctx: ReqCtx, status: string,
  audience: Audience): Promise<void> {
  if (!await canSee(ctx, status, audience)) throw new ApiError("NOT_FOUND");
}

/** Every link in the bodies is https (422 INTRANET_LINK_INVALID). */
export function checkBodies(...bodies: (string | undefined | null)[]) {
  for (const b of bodies) {
    if (b === undefined || b === null) continue;
    const r = checkMarkup(b);
    if (!r.ok) {
      throw new ApiError("INTRANET_LINK_INVALID",
        "Links must start with https://.");
    }
  }
}

export async function intranetAudit(ctx: ReqCtx, action: string,
  entityType: string, id: string, data: AuditData): Promise<void> {
  await assistAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType, entityId: id, data });
}
