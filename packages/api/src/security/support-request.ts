import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { hrAudit } from "../audit/hr-audit";
import { SUPPORT_ROUTE_MAP } from "./support-routes";
import { gateSupportRequest } from "./support-service";
import { openSupportWorkspace } from "./support-store";

/**
 * The request gate for a request made under a support seat (security
 * review, support finding A). A request says which seat it uses in the
 * X-Support-Seat header. It is served only when the seat is live, holds
 * the route's scope, and is held by the signed-in account's email, and
 * the route is in the map. Every other request under a seat is refused
 * with FORBIDDEN, and the refusal is logged and audited. The refusal is
 * returned (not thrown) so the caller's transaction commits the row.
 */

export const SUPPORT_SEAT_HEADER = "x-support-seat";

/** The seat id a request names, or null for an ordinary request. */
export function seatIdOf(header: string | undefined): string | null {
  if (header === undefined) return null;
  const id = header.trim();
  return id === "" ? null : id;
}

export async function supportRequestRefusal(tx: Db, companyId: string,
  seatId: string, routeId: string, holderEmail: string, now: Date,
  actorUserId: string): Promise<ApiError | null> {
  const at = now.getTime();
  const ws = await openSupportWorkspace(tx, companyId, at, false);
  const d = gateSupportRequest(ws.store, seatId, holderEmail, routeId, at,
    SUPPORT_ROUTE_MAP);
  await ws.flush(tx, companyId);
  await hrAudit(tx, { companyId, at: now.toISOString(), actorUserId,
    action: d.allowed ? "support.request-opened"
      : "support.request-refused",
    entityType: "support-seat", entityId: companyId,
    data: { supportRoute: routeId, supportDecision: d.reason } });
  if (d.allowed) return null;
  return new ApiError("FORBIDDEN", undefined, { reason: d.reason });
}
