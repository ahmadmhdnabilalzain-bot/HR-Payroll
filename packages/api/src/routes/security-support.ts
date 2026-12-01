import type {
  SupportAccessLogList,
  SupportOpenRequest,
  SupportOpenResponse,
  SupportSeat,
  SupportSeatGrant,
  SupportSeatList,
} from "@payroll/contract";
import type { AppDeps } from "../deps";
import { register, Refuse, type App, type ReqCtx } from "../http/context";
import { auditFor } from "../audit/hr-audit";
import { ApiError } from "../http/errors";
import { UUID } from "../db/tenant";
import { SUPPORT_ROUTE_MAP } from "../security/support-routes";
import {
  loadSupportAccessLog,
  loadSupportSeats,
  openSupportWorkspace,
} from "../security/support-store";
import { attemptOpen, grantSupportSeat,
  revokeSupportSeat } from "../security/support-service";

/**
 * Support seats (security review, B1): IT or HR grant a time-boxed seat
 * with named scopes, revoke it, and the vendor's support staff check
 * what a seat may open. Every grant, revoke and attempt is audited;
 * every attempt is also a log row (written by the service).
 */

type Id = { id: string };
type Ctx<B = unknown, P = unknown> = ReqCtx<B, unknown, P>;

const nowMs = (ctx: Ctx) => ctx.deps.now().getTime();

async function listSeats(ctx: Ctx): Promise<SupportSeatList> {
  const seats = await loadSupportSeats(ctx.tx, ctx.tenant!.companyId,
    nowMs(ctx), false);
  return { seats };
}

/**
 * Grant a seat. The id is made here, so a repeat is a collision of
 * random ids; the service refuses it anyway and the refusal is a 400
 * on the id field (no 409 code exists for it yet).
 */
async function grantSeat(ctx: Ctx<SupportSeatGrant>):
  Promise<SupportSeat | Refuse> {
  const companyId = ctx.tenant!.companyId;
  const id = ctx.deps.newId();
  const ws = await openSupportWorkspace(ctx.tx, companyId, nowMs(ctx),
    true);
  ws.reasons.set(id, ctx.body.reason);
  const r = grantSupportSeat(ws.store, { ...ctx.body, id,
    grantedBy: ctx.user!.id }, nowMs(ctx));
  if (!r.ok) {
    // A refusal commits (Refuse, not a throw), so its audit row lands.
    await auditFor(ctx, "support-seat",
      "security.support-seat-grant-refused", companyId,
      { errorCode: "VALIDATION_FAILED" });
    return new Refuse(new ApiError("VALIDATION_FAILED", undefined,
      { fields: [r.problem === "ID_TAKEN" ? "id" : "body"] }));
  }
  await ws.flush(ctx.tx, companyId);
  await auditFor(ctx, "support-seat", "support.seat-granted", r.seat.id);
  return r.seat;
}

async function revokeSeat(ctx: Ctx<unknown, Id>):
  Promise<SupportSeat | Refuse> {
  const companyId = ctx.tenant!.companyId;
  const ws = await openSupportWorkspace(ctx.tx, companyId, nowMs(ctx),
    true);
  const r = revokeSupportSeat(ws.store, ctx.params.id, nowMs(ctx),
    ctx.user!.id);
  if (!r.ok) {
    await auditFor(ctx, "support-seat",
      "security.support-seat-revoke-refused", companyId,
      { errorCode: "NOT_FOUND" });
    return new Refuse(new ApiError("NOT_FOUND"));
  }
  await ws.flush(ctx.tx, companyId);
  await auditFor(ctx, "support-seat", "support.seat-revoked", r.seat.id);
  return r.seat;
}

/** One attempt: opened or refused, logged and audited either way. */
async function openRoute(ctx: Ctx<SupportOpenRequest, Id>)
  : Promise<SupportOpenResponse> {
  const companyId = ctx.tenant!.companyId;
  const ws = await openSupportWorkspace(ctx.tx, companyId, nowMs(ctx),
    false);
  const d = attemptOpen(ws.store, ctx.params.id, ctx.body.scope,
    ctx.body.routeId, nowMs(ctx), SUPPORT_ROUTE_MAP);
  await ws.flush(ctx.tx, companyId);
  // The audit entity is a uuid: an unknown seat id (not a uuid) is
  // audited against the company instead, so the refusal still lands.
  const entityId = UUID.test(ctx.params.id) ? ctx.params.id : companyId;
  await auditFor(ctx, "support-seat",
    d.allowed ? "support.access-opened" : "support.access-refused",
    entityId);
  return { allowed: d.allowed, reason: d.reason };
}

async function accessLog(ctx: Ctx): Promise<SupportAccessLogList> {
  return { entries: await loadSupportAccessLog(ctx.tx,
    ctx.tenant!.companyId) };
}

export function registerSupportSeatRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listSupportSeats", listSeats);
  register(app, deps, "grantSupportSeat", grantSeat);
  register(app, deps, "revokeSupportSeat", revokeSeat);
  register(app, deps, "attemptSupportOpen", openRoute);
  register(app, deps, "listSupportAccessLog", accessLog);
}
