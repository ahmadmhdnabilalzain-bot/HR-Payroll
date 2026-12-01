import {
  type SupportAccessLogEntry,
  type SupportScope,
  type SupportSeat,
  type SupportSeatGrant,
} from "@payroll/contract";
import { supportMayOpen, supportMayOpenFor, isPayRoute,
  type SupportDecision, type SupportRouteMap } from "./support-guard";
import { grantSeat, revokeSeat, type GrantProblem } from "./support-seat";

/**
 * Support access service: the seat and route rules wired to a store.
 * Pure: the store is passed in, and the clock is passed in as `now`
 * (epoch ms). Nothing here writes the audit trail. Each grant and
 * revoke returns an audit record for the caller to write with
 * `appendAudit`, and each attempt to open a route leaves one log entry.
 */

/**
 * Where seats and the access log are kept. The clock is never read
 * here: `now` is passed in (see support-guard.ts).
 */
export interface SupportStore {
  seats(): SupportSeat[];
  putSeat(seat: SupportSeat): void;
  log(): SupportAccessLogEntry[];
  appendLog(entry: SupportAccessLogEntry): void;
}

/** The audit record a grant or revoke hands back to the caller. */
export interface SupportAuditRecord {
  action: "support.seat-granted" | "support.seat-revoked";
  seatId: string;
  at: number;
  actor: string;
}

/** Problems a grant can report: the seat rules, or a repeated id. */
export type SupportGrantProblem = GrantProblem | "ID_TAKEN";

export type SupportGrantResult =
  | { ok: true; seat: SupportSeat; audit: SupportAuditRecord }
  | { ok: false; problem: SupportGrantProblem };

export type SupportRevokeResult =
  | { ok: true; seat: SupportSeat; audit: SupportAuditRecord }
  | { ok: false; problem: "NO_SEAT" };

/** Input to a grant: what IT or HR submit, plus the id and the granter. */
export type SupportSeatInput = SupportSeatGrant & {
  id: string;
  grantedBy: string;
};

/** An in-memory store, for tests and for the pure service. */
export function createMemorySupportStore(): SupportStore {
  const seats = new Map<string, SupportSeat>();
  const log: SupportAccessLogEntry[] = [];
  return {
    seats: () => [...seats.values()],
    putSeat: (seat) => { seats.set(seat.id, seat); },
    log: () => [...log],
    appendLog: (entry) => { log.push(entry); },
  };
}

/**
 * Validate a grant and store the seat. A seat id is never reused: a
 * second grant with the same id is refused, so a revoked seat cannot
 * be brought back by granting its id again.
 */
export function grantSupportSeat(store: SupportStore,
  input: SupportSeatInput, now: number): SupportGrantResult {
  if (store.seats().some((s) => s.id === input.id)) {
    return { ok: false, problem: "ID_TAKEN" };
  }
  const result = grantSeat({ id: input.id, grantedBy: input.grantedBy,
    scopes: input.scopes, fromIso: input.fromIso, toIso: input.toIso,
    reason: input.reason, supportName: input.supportName,
    supportEmail: input.supportEmail }, now);
  if (!result.ok) return { ok: false, problem: result.problem };
  store.putSeat(result.seat);
  const audit: SupportAuditRecord = { action: "support.seat-granted",
    seatId: result.seat.id, at: now, actor: input.grantedBy };
  return { ok: true, seat: result.seat, audit };
}

/**
 * Revoke a seat now, effective at once. Revoking a seat that is already
 * revoked keeps its first revoke time. `actor` is the person revoking.
 */
export function revokeSupportSeat(store: SupportStore, seatId: string,
  now: number, actor: string): SupportRevokeResult {
  const found = store.seats().find((s) => s.id === seatId);
  if (found === undefined) return { ok: false, problem: "NO_SEAT" };
  const seat = revokeSeat(found, now);
  store.putSeat(seat);
  const audit: SupportAuditRecord = { action: "support.seat-revoked",
    seatId, at: now, actor };
  return { ok: true, seat, audit };
}

/**
 * One attempt by support to open a route. Pay is refused here before
 * the route map is consulted, even if the map lists the route. Every
 * attempt, opened or refused, appends exactly one log entry.
 */
export function attemptOpen(store: SupportStore, seatId: string,
  scope: SupportScope, routeId: string, now: number,
  routes: SupportRouteMap): SupportDecision {
  const decision: SupportDecision = isPayRoute(routeId)
    ? refusePay(seatId, scope, routeId, now)
    : supportMayOpen(store.seats(), seatId, scope, routeId, now, routes);
  store.appendLog(decision.entry);
  return decision;
}

function refusePay(seatId: string, scope: SupportScope, routeId: string,
  now: number): SupportDecision {
  return { allowed: false, reason: "PAY_NEVER",
    entry: { at: now, seatId, scope, route: routeId,
      outcome: "refused", reason: "PAY_NEVER" } };
}

/**
 * One request made under a seat, to a route the seat may open. The
 * decision is logged, opened or refused, like an attempt. The caller
 * (the request gate) refuses the request when the decision is refused.
 */
export function gateSupportRequest(store: SupportStore, seatId: string,
  holderEmail: string, routeId: string, now: number,
  routes: SupportRouteMap): SupportDecision {
  const decision = supportMayOpenFor(store.seats(), seatId, holderEmail,
    routeId, now, routes);
  store.appendLog(decision.entry);
  return decision;
}
