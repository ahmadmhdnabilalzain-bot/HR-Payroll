import type {
  SupportAccessLogEntry,
  SupportScope,
  SupportSeat,
} from "@payroll/contract";
import { statusOf } from "./support-seat";

/**
 * The support route guard. Every attempt by support to open a route
 * comes through here and leaves a log entry, opened or refused. Pure:
 * the caller appends the returned entry with `recordAccess`.
 */

export interface SupportDecision {
  allowed: boolean;
  reason: string;
  entry: SupportAccessLogEntry;
}

/**
 * True for a route that is, or sits under, the pay area. Pay is never
 * open to a support seat, so this is checked before the seat itself.
 */
export function isPayRoute(routeId: string): boolean {
  return routeId.toLowerCase().includes("pay");
}

/**
 * May this support seat open this route for this scope at `now`?
 * A pay route is refused first, whatever the seat holds. Then the
 * seat must exist, be active (not scheduled, expired or revoked), and
 * hold the scope.
 */
export function supportMayOpen(seats: readonly SupportSeat[],
  seatId: string, scope: SupportScope, routeId: string, now: number)
  : SupportDecision {
  const refuse = (reason: string): SupportDecision => ({ allowed: false,
    reason, entry: entryOf(seatId, scope, routeId, now, "refused", reason) });
  if (isPayRoute(routeId)) {
    return refuse("Pay is never open to support access.");
  }
  const seat = seats.find((s) => s.id === seatId);
  if (seat === undefined) return refuse("No support seat has this id.");
  const status = statusOf(seat, now);
  if (status === "revoked") return refuse("This support seat was revoked.");
  if (status === "expired") return refuse("This support seat has expired.");
  if (status === "scheduled") {
    return refuse("This support seat has not started yet.");
  }
  if (!seat.scopes.includes(scope)) {
    return refuse("This support seat does not include this scope.");
  }
  const reason = "Opened inside the support seat's window.";
  return { allowed: true, reason, entry: entryOf(seatId, scope, routeId,
    now, "opened", reason) };
}

function entryOf(seatId: string, scope: SupportScope, route: string,
  at: number, outcome: "opened" | "refused", reason: string)
  : SupportAccessLogEntry {
  return { at, seatId, scope, route, outcome, reason };
}
