import type { SupportDecisionCode, SupportSeat } from "@payroll/contract";
import { isPayRoute, supportMayOpen, type SupportRouteMap }
  from "../../../../packages/api/src/security/support-guard";
import type { AreaRoute } from "./types";

/**
 * The shell's route guard for support seats (security review, B1).
 * Deny by default: a support seat opens a path only when the path is
 * in SUPPORT_ROUTE_MAP, the seat is active at `now`, and the seat holds
 * the one scope the map gives that path. Pay and money are refused
 * before anything else, whatever the seat holds. Pure: `now` is passed
 * in (the demo clock), never read here.
 */

/**
 * Sections that show money. Each pay area (nav/areas: pay.ts, core.ts,
 * intel-pay.ts, pay-variable.ts, recon.ts, sweep-pay.ts, sandbox.ts,
 * cost.ts, shifts.ts, payroll-extras.ts) opens one of these or a page
 * that isPayRoute names; the list catches the names that carry no pay
 * word (otherpay, ledger, books). A superset is safe: it only refuses.
 */
export const MONEY_SECTIONS: readonly string[] = [
  "pay", "pay-run", "payhist", "payelements", "selpay", "attpay",
  "paypolicy", "intel-pay", "payments", "payables",
  "ledger", "books", "otherpay", "other-pay", "expenses", "exppolicy",
  "loanask", "leaveadv", "bankchan", "gratacc", "taxreturns", "budgets",
  "billing", "entities", "sales",
];

/**
 * Route id -> the one scope that opens it. Matched exactly on the
 * dotted id (section, then rest): a sub-page needs its own entry, so
 * `reports.summary` (one person's pay) stays shut under `reports`.
 */
export const SUPPORT_ROUTE_MAP: SupportRouteMap = {
  "reports": "reports-read",
  "reports.audit": "reports-read",
  "helpdesk": "helpdesk-read",
  "helpdesk.tickets": "helpdesk-read",
  "setup.company": "setup-read",
};

/** The viewer a support seat signs in as (nav/seats.ts `Seat.support`). */
export interface SupportViewer {
  seatId: string;
  seats: readonly SupportSeat[];
  now: number;
}

export interface SupportPathInput {
  seatId: string;
  seats: readonly SupportSeat[];
  path: AreaRoute;
  now: number;
}

export interface SupportPathDecision {
  allowed: boolean;
  reason: SupportDecisionCode;
}

/** The dotted route id of a path: "reports.audit", "pay-run.review". */
export function routeIdOf(r: AreaRoute): string {
  return [r.section, ...(r.rest ?? [])].join(".");
}

/** May the seat open this path at `now`, and if not, why. */
export function supportPathDecision(input: SupportPathInput)
  : SupportPathDecision {
  const id = routeIdOf(input.path);
  if (MONEY_SECTIONS.includes(input.path.section) || isPayRoute(id)) {
    return { allowed: false, reason: "PAY_NEVER" };
  }
  const scope = Object.hasOwn(SUPPORT_ROUTE_MAP, id) ?
    SUPPORT_ROUTE_MAP[id] : undefined;
  // The scope is only used when the route is in the map; with no entry
  // the pure rule answers ROUTE_NOT_OPEN before it reads the scope.
  if (scope === undefined) return { allowed: false, reason: "ROUTE_NOT_OPEN" };
  const d = supportMayOpen(input.seats, input.seatId, scope, id,
    input.now, SUPPORT_ROUTE_MAP);
  return { allowed: d.allowed, reason: d.reason };
}

/** True when the support viewer may open the path (the shell's guard). */
export function supportPathOpen(v: SupportViewer, path: AreaRoute): boolean {
  return supportPathDecision({ seatId: v.seatId, seats: v.seats, path,
    now: v.now }).allowed;
}

/** The seats the demo holds (the store's field; none until it exists). */
export function supportSeatsOf(state: {
  readonly supportSeats?: readonly SupportSeat[] }): readonly SupportSeat[] {
  return state.supportSeats ?? [];
}

/** The state fields a support sign-in reads. */
export interface SupportState {
  /** The seat id of a support sign-in ("support:<seatId>"), else null. */
  supportId?: string | null;
  supportSeats?: readonly SupportSeat[];
  /** The demo clock in epoch ms; a seat is judged only at a known time. */
  supportNow?: number;
}

/** The seat id in a stored sign-in word, or null when it is not one. */
export function supportIdOf(signedIn: string | null): string | null {
  if (signedIn === null || !signedIn.startsWith("support:")) return null;
  const id = signedIn.slice("support:".length);
  return id === "" ? null : id;
}

/**
 * The support viewer of a state, or undefined for anyone else. With no
 * clock the seats are withheld, so the viewer is refused (NO_SEAT).
 */
export function supportViewerOf(s: SupportState): SupportViewer | undefined {
  if (typeof s.supportId !== "string" || s.supportId === "") return undefined;
  const now = s.supportNow;
  if (typeof now !== "number" || !Number.isFinite(now)) {
    return { seatId: s.supportId, seats: [], now: 0 };
  }
  return { seatId: s.supportId, seats: supportSeatsOf(s), now };
}
