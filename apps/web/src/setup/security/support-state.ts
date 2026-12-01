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
import type { Stamp } from "../access/state";

/**
 * The support seats granted by IT or HR, and what support tried to open
 * (security review, B1). A pure reducer: the page passes `now` (the
 * demo clock) in each action, so the reducer never reads the real time.
 * Every grant, revoke and visit leaves an audit entry, and the entries
 * hold codes, not words, so each locale words them on the screen.
 */

export type SupportAuditKind = "grant" | "revoke" | "opened" | "refused";

export interface SupportAuditEntry {
  id: string;
  kind: SupportAuditKind;
  seatId: string;
  /** Set for a visit: the scope and route support tried. */
  scope: SupportScope | null;
  route: string | null;
  /** Set for a grant: the reason the IT or HR person gave. */
  note: string | null;
  stamp: Stamp;
}

export interface SupportSlice {
  seats: readonly SupportSeat[];
  /** Every attempt by support, opened or refused, oldest first. */
  visits: readonly SupportAccessLogEntry[];
  audit: readonly SupportAuditEntry[];
  /** Counter for ids, made in the reducer so StrictMode stays sound. */
  nextId: number;
}

export type SupportAction =
  | { type: "support-grant";
    request: Omit<SeatRequest, "id" | "grantedBy">;
    grantedBy: string; now: number; stamp: Stamp }
  | { type: "support-revoke"; id: string; now: number; stamp: Stamp }
  | { type: "support-visit"; seatId: string; scope: SupportScope;
    route: string; now: number; stamp: Stamp };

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
export const SUPPORT_INITIAL: SupportSlice = { seats: [], visits: [],
  audit: [], nextId: 1 };

export function reduceSupport<S extends SupportSlice>(s: S,
  a: SupportAction): S {
  switch (a.type) {
    case "support-grant": {
      const id = `sup-${s.nextId}`;
      const r = grantSeat({ ...a.request, id, grantedBy: a.grantedBy },
        a.now);
      // The page checks the grant first and shows the problem; a refused
      // grant changes nothing here either.
      if (!r.ok) return s;
      return { ...s, seats: [...s.seats, r.seat],
        audit: [...s.audit, { id: `sup-aud-${s.nextId + 1}`, kind: "grant",
          seatId: id, scope: null, route: null, note: a.request.reason,
          stamp: a.stamp }],
        nextId: s.nextId + 2 };
    }
    case "support-revoke": {
      const seat = s.seats.find((x) => x.id === a.id);
      if (seat === undefined || seat.revokedAt !== null) return s;
      return { ...s, seats: s.seats.map((x) => x.id === a.id
        ? revokeSeat(x, a.now) : x),
      audit: [...s.audit, { id: `sup-aud-${s.nextId}`, kind: "revoke",
        seatId: a.id, scope: null, route: null, note: null,
        stamp: a.stamp }],
      nextId: s.nextId + 1 };
    }
    case "support-visit": {
      const d = supportMayOpen(s.seats, a.seatId, a.scope, a.route, a.now,
        SUPPORT_ROUTES);
      return { ...s, visits: [...s.visits, d.entry],
        audit: [...s.audit, { id: `sup-aud-${s.nextId}`,
          kind: d.allowed ? "opened" : "refused", seatId: a.seatId,
          scope: a.scope, route: a.route, note: null, stamp: a.stamp }],
        nextId: s.nextId + 1 };
    }
  }
}
