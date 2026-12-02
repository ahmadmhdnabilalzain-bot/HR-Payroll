import type { SupportDecisionCode } from "@payroll/contract";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { hrAudit } from "../audit/hr-audit";
import { SUPPORT_ROUTE_MAP } from "./support-routes";
import { gateSupportRequest } from "./support-service";
import { openSupportWorkspace } from "./support-store";

/**
 * The request gate for a request made under a support seat (security
 * review, support findings A and 1). A request says which seat it uses in
 * the X-Support-Seat header. It is served only when the seat is live, holds
 * the route's scope, is held by the signed-in account's email, and the
 * route is in the map. Every other request under a seat is refused with
 * FORBIDDEN, and the refusal is logged and audited.
 *
 * Finding 1: an account that holds ANY seat of the company (live, scheduled,
 * expired or revoked) is a holder. A holder's request that names no seat is
 * refused, so the holder's own membership cannot be used beside the seat.
 * Ordinary members, who hold no seat, are unaffected.
 *
 * The refusal is returned (not thrown) so the caller's transaction commits
 * the refusal's audit row and log row.
 */

export const SUPPORT_SEAT_HEADER = "x-support-seat";

/** The seat id a request names, or null for an ordinary request. */
export function seatIdOf(header: string | undefined): string | null {
  if (header === undefined) return null;
  const id = header.trim();
  return id === "" ? null : id;
}

/** One request, as the gate reads it. */
export interface SeatRequest {
  companyId: string;
  /** The account the request is made as: the user, or a key's service user. */
  userId: string;
  /** The e-mail the holder rule reads: the signed-in account's, or a
   * key creator's. */
  email: string;
  /** The seat named in X-Support-Seat, or null when the request names none. */
  seatId: string | null;
  routeId: string;
}

type AuditAction = Parameters<typeof hrAudit>[1]["action"];

/** Whether an account holds any seat of the company, whatever its status. */
async function holdsSupportSeat(tx: Db, companyId: string,
  email: string): Promise<boolean> {
  const address = email.trim().toLowerCase();
  if (address === "") return false;
  const rows = await tx.query<{ held: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM security_support_seats
       WHERE company_id = $1 AND lower(support_email) = $2) AS held`,
    [companyId, address]);
  return rows[0]?.held === true;
}

async function audit(tx: Db, r: SeatRequest, now: Date,
  action: AuditAction, decision: SupportDecisionCode): Promise<void> {
  await hrAudit(tx, { companyId: r.companyId, at: now.toISOString(),
    actorUserId: r.userId, action, entityType: "support-seat",
    entityId: r.companyId,
    data: { supportRoute: r.routeId, supportDecision: decision } });
}

/**
 * The seat gate for one request. With no seat named, only a holder is
 * refused (NO_SEAT). With a seat named, the seat rules decide.
 */
export async function supportRequestRefusal(tx: Db, r: SeatRequest,
  now: Date): Promise<ApiError | null> {
  if (r.seatId === null) {
    if (!await holdsSupportSeat(tx, r.companyId, r.email)) return null;
    await audit(tx, r, now, "support.request-refused", "NO_SEAT");
    return new ApiError("FORBIDDEN", undefined, { reason: "NO_SEAT" });
  }
  const at = now.getTime();
  const ws = await openSupportWorkspace(tx, r.companyId, at, false);
  const d = gateSupportRequest(ws.store, r.seatId, r.email, r.routeId, at,
    SUPPORT_ROUTE_MAP);
  await ws.flush(tx, r.companyId);
  await audit(tx, r, now, d.allowed ? "support.request-opened"
    : "support.request-refused", d.reason);
  if (d.allowed) return null;
  return new ApiError("FORBIDDEN", undefined, { reason: d.reason });
}

/**
 * An API key carries the reach of the person who made it (created_by),
 * so a key made by a seat holder is refused as that holder's requests are.
 * A key names no seat (keys never read X-Support-Seat), so it is refused
 * outright. Runs in the key's company transaction.
 */
export async function keyHolderRefusal(tx: Db, companyId: string,
  keyUserId: string, creatorId: string, routeId: string, now: Date)
  : Promise<ApiError | null> {
  const rows = await tx.query<{ email: string }>(
    "SELECT email FROM users WHERE id = $1", [creatorId]);
  return supportRequestRefusal(tx, { companyId, userId: keyUserId,
    email: rows[0]?.email ?? "", seatId: null, routeId }, now);
}
