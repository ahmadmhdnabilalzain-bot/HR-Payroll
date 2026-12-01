import {
  type SupportAccessLogEntry,
  type SupportDecisionCode,
  type SupportScope,
  type SupportSeat,
} from "@payroll/contract";
import { statusOf } from "./support-seat";

/**
 * The support route guard. Every attempt by support to open a route
 * comes through here and leaves a log entry, opened or refused. Pure:
 * the caller appends the returned entry with `recordAccess`. The
 * reason is a code, so the screen words it in each locale.
 *
 * Deny by default: a route opens only when it is listed in the route
 * map with the one scope it needs, the seat is active, and the seat
 * holds that scope. Pay is refused before anything else.
 */

export interface SupportDecision {
  allowed: boolean;
  reason: SupportDecisionCode;
  entry: SupportAccessLogEntry;
}

/** Route id -> the one scope that opens it. Unlisted routes stay shut. */
export type SupportRouteMap = Readonly<Record<string, SupportScope>>;

/**
 * Words that mark a route as pay. A route id is split on dots, dashes
 * and underscores and each part is compared exactly, so "reports.pay",
 * "Pay.Run" and "setup-pay-rules" are all caught, while "display" is not.
 */
const PAY_WORDS: ReadonlySet<string> = new Set([
  "pay", "pays", "payroll", "payslip", "payslips", "payment", "payments",
  "salary", "salaries", "wps", "sif", "settlement", "settlements",
]);

export function isPayRoute(routeId: string): boolean {
  // Camel case is split first, so getPayRun reads as get, pay, run.
  return routeId.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase()
    .split(/[\s./_-]+/)
    .some((part) => PAY_WORDS.has(part));
}

/**
 * May this support seat open this route for this scope at `now`?
 * Order: pay refused; route not in the map refused; seat missing,
 * revoked, expired or not started refused; the route's scope must be
 * the scope asked for and held by the seat.
 */
export function supportMayOpen(seats: readonly SupportSeat[],
  seatId: string, scope: SupportScope, routeId: string, now: number,
  routes: SupportRouteMap): SupportDecision {
  const decide = (reason: SupportDecisionCode): SupportDecision => ({
    allowed: reason === "OPENED", reason,
    entry: { at: now, seatId, scope, route: routeId,
      outcome: reason === "OPENED" ? "opened" : "refused", reason } });
  if (isPayRoute(routeId)) return decide("PAY_NEVER");
  const needed = Object.hasOwn(routes, routeId) ? routes[routeId] : undefined;
  if (needed === undefined) return decide("ROUTE_NOT_OPEN");
  const seat = seats.find((s) => s.id === seatId);
  if (seat === undefined) return decide("NO_SEAT");
  const status = statusOf(seat, now);
  if (status === "revoked") return decide("REVOKED");
  if (status === "expired") return decide("EXPIRED");
  if (status === "scheduled") return decide("NOT_STARTED");
  if (needed !== scope || !seat.scopes.includes(scope)) {
    return decide("SCOPE_NOT_GRANTED");
  }
  return decide("OPENED");
}

/**
 * May the caller, signed in as `holderEmail`, open this route under the
 * seat? The route's own scope is read from the map, so a request names
 * only the seat and the route. Everything `supportMayOpen` refuses stays
 * refused. Then the seat must be held by this identity: a seat that
 * another person holds opens nothing (NOT_HOLDER). An unlisted or pay
 * route is refused by `supportMayOpen` before its scope is read.
 */
export function supportMayOpenFor(seats: readonly SupportSeat[],
  seatId: string, holderEmail: string, routeId: string, now: number,
  routes: SupportRouteMap): SupportDecision {
  const needed = Object.hasOwn(routes, routeId) ? routes[routeId] : undefined;
  const scope = needed ?? "reports-read";
  const decision = supportMayOpen(seats, seatId, scope, routeId, now, routes);
  if (!decision.allowed) return decision;
  const seat = seats.find((s) => s.id === seatId);
  const held = seat !== undefined && seat.supportEmail !== ""
    && seat.supportEmail === holderEmail.trim().toLowerCase();
  if (held) return decision;
  return { allowed: false, reason: "NOT_HOLDER",
    entry: { ...decision.entry, outcome: "refused", reason: "NOT_HOLDER" } };
}
