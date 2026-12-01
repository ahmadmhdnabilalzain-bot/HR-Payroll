import type {
  SupportAccessLogEntry,
  SupportScope,
  SupportSeat,
} from "@payroll/contract";
// The pure seat rules are the server's own (packages/api), so the demo
// and the server give the same answer for the same seat and time.
import { supportMayOpen, type SupportRouteMap }
  from "../../../../../packages/api/src/security/support-guard";
import { grantSeat, revokeSeat, type SeatRequest }
  from "../../../../../packages/api/src/security/support-seat";
import type { AuditCtx } from "../../kernel/define";
import type { AuditAddition } from "../../demo/audit-state";

/**
 * The support seats granted by IT or HR, and what support tried to open
 * (security review, B1). Two slices of the demo store: `supportSeats`
 * (the seats, and the reason each was given) and `supportLog` (every
 * visit, opened or refused). Pure: the page passes `now` (the demo
 * clock) in each action, so the reducers never read the real time.
 * Each change is written to the audit trail by supportAudit below.
 */

/** Seats and the reason given for each, keyed by seat id. */
export interface SupportSeatsSlice {
  supportSeats: readonly SupportSeat[];
  supportReasons: Readonly<Record<string, string>>;
}

/** Every attempt by support, opened or refused, oldest first. */
export interface SupportLogSlice {
  supportLog: readonly SupportAccessLogEntry[];
}

export type SupportSeatAction =
  | { type: "support-grant";
    request: Omit<SeatRequest, "id" | "grantedBy">;
    grantedBy: string; now: number }
  | { type: "support-revoke"; id: string; now: number };

export type SupportVisitAction = { type: "support-visit"; seatId: string;
  scope: SupportScope; route: string; now: number };

/**
 * The routes support may open in the demo, each with the one scope that
 * opens it. Any other route stays shut (deny by default).
 */
export const SUPPORT_ROUTES: SupportRouteMap = {
  "reports.audit": "reports-read",
  "helpdesk.tickets": "helpdesk-read",
  "setup.company": "setup-read",
};

/** Default: no seats, so the support vendor sees nothing. */
export const SUPPORT_SEATS_INITIAL: SupportSeatsSlice = {
  supportSeats: [], supportReasons: {},
};
export const SUPPORT_LOG_INITIAL: SupportLogSlice = { supportLog: [] };

/** The seat id for the next grant: one more than the seats held. */
const nextSeatId = (s: SupportSeatsSlice): string =>
  `sup-${s.supportSeats.length + 1}`;

export function reduceSupportSeats<S extends SupportSeatsSlice>(s: S,
  a: SupportSeatAction): S {
  switch (a.type) {
    case "support-grant": {
      const id = nextSeatId(s);
      const r = grantSeat({ ...a.request, id, grantedBy: a.grantedBy },
        a.now);
      // A refused grant changes nothing; the page shows the problem first.
      if (!r.ok) return s;
      return { ...s, supportSeats: [...s.supportSeats, r.seat],
        supportReasons: { ...s.supportReasons, [id]: a.request.reason } };
    }
    case "support-revoke": {
      const seat = s.supportSeats.find((x) => x.id === a.id);
      if (seat === undefined || seat.revokedAt !== null) return s;
      return { ...s, supportSeats: s.supportSeats.map((x) => x.id === a.id
        ? revokeSeat(x, a.now) : x) };
    }
  }
}

export function reduceSupportLog<S extends SupportSeatsSlice & SupportLogSlice>
  (s: S, a: SupportVisitAction): S {
  const d = supportMayOpen(s.supportSeats, a.seatId, a.scope, a.route,
    a.now, SUPPORT_ROUTES);
  return { ...s, supportLog: [...s.supportLog, d.entry] };
}

/** Whether a visit would open, for the audit line (pure, as the reducer). */
export function visitOpens(s: SupportSeatsSlice, a: SupportVisitAction)
  : boolean {
  return supportMayOpen(s.supportSeats, a.seatId, a.scope, a.route, a.now,
    SUPPORT_ROUTES).allowed;
}

/**
 * One audit line per grant, revoke and visit. The grant line names the
 * scopes and the dates, never the reason (the seat keeps that).
 */
export function supportAudit(a: SupportSeatAction | SupportVisitAction,
  c: AuditCtx): AuditAddition | null {
  const subject = { kind: "support-seat", id: "support",
    label: "Support access" };
  switch (a.type) {
    case "support-grant": {
      const from = a.request.fromIso.slice(0, 10);
      const to = a.request.toIso.slice(0, 10);
      return c.make("access.support-seat-granted", "access", subject,
        `${c.who} granted support access (${a.request.scopes.join(", ")})` +
        ` from ${from} to ${to}.`);
    }
    case "support-revoke":
      return c.make("access.support-seat-revoked", "access", subject,
        `${c.who} revoked a support seat.`);
    case "support-visit":
      return c.make(visitOpens(c.s, a) ? "access.support-opened"
        : "access.support-refused", "access", subject,
      `Support ${visitOpens(c.s, a) ? "opened" : "was refused"} ` +
        `${a.route} on seat ${a.seatId}.`);
  }
}
