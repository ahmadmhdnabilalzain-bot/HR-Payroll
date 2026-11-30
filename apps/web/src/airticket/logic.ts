import {
  airticketBalance,
  airticketDueDates,
  airticketLineState,
  fils,
  type AirticketBalance,
  type AirticketTerms,
  type Fils,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor, visibleIds } from "../demo/time-off";
import {
  atBandsOf,
  atEnabled,
  type AirticketSlice,
  type AtClaim,
  type AtTerms,
} from "./state";

/** What the rules need of the store (a port reads only this). */
export type AtView = AirticketSlice & Pick<DemoState, "role" |
  "seatGrants" | "readOnly">;

export const toTerms = (t: AtTerms): AirticketTerms => ({
  everyMonths: t.everyMonths, cabin: t.cabin, route: t.route,
  allowance: fils(BigInt(t.allowance)),
  covered: { self: t.self, spouse: t.spouse, children: t.children },
  forfeitAfterMonths: t.forfeitAfterMonths, cashInLieu: t.cashInLieu });

export interface AtEntitlement {
  employeeId: string;
  start: string;
  terms: AtTerms;
  /** Where the terms come from: this person's own, or the grade. */
  source: "person" | "grade";
}

/** The terms in force for one person, or null (not covered). A UAE
 * national is covered only by a person's own entitlement. */
export function atEntitlementOf(d: DemoData, s: AirticketSlice,
  employeeId: string): AtEntitlement | null {
  const p = d.people.person(employeeId);
  if (p === null || p.leftOn !== null) return null;
  const own = s.atEntitlements[employeeId]?.at(-1);
  if (own !== undefined) return { employeeId, start: own.start,
    terms: own.terms, source: "person" };
  if (p.uaeNational) return null;
  const band = [...atBandsOf(s)].sort((a, b) => b.minGrade - a.minGrade)
    .find((b) => b.minGrade <= p.grade);
  return band === undefined ? null : { employeeId, start: p.joinedOn,
    terms: band.terms, source: "grade" };
}

const lines = (s: AirticketSlice, id: string) =>
  s.atClaims.filter((c) => c.employeeId === id).map((c) => ({
    amount: fils(BigInt(c.amount)), state: airticketLineState(c.state) }));

export interface AtPosition {
  entitlement: AtEntitlement;
  terms: AirticketTerms;
  balance: AirticketBalance;
  nextDue: string;
  asOf: string;
}

/** Entitlement, balance and next due date of one person. */
export function atPositionOf(d: DemoData, s: AirticketSlice,
  employeeId: string): AtPosition | null {
  const entitlement = atEntitlementOf(d, s, employeeId);
  if (entitlement === null) return null;
  const asOf = d.people.asOf;
  const terms = toTerms(entitlement.terms);
  const balance = airticketBalance(entitlement.start, asOf, terms,
    lines(s, employeeId));
  const nextDue = airticketDueDates(entitlement.start, asOf,
    terms.everyMonths).next;
  return { entitlement, terms, balance, nextDue, asOf };
}

/** The link row: one claim and the request it points at. */
export interface AirticketLinkRow {
  claimId: string;
  requestId: string;
  state: AtClaim["state"];
}

export interface AirticketAllowance {
  available: Fils;
  accrued: Fils;
  claimed: Fils;
  pending: Fils;
  nextDue: string;
  links: AirticketLinkRow[];
}

/**
 * THE PORT. The allowance of one person, read-only, for any page that
 * wants to show it (the air-ticket request page, later). Null while the
 * module is off or the person has no entitlement. Amounts are fils:
 * draw them with Money so Hide amounts and IT stay masked.
 */
export function airticketAllowanceFor(state: AirticketSlice,
  employeeId: string, d: DemoData): AirticketAllowance | null {
  if (!atEnabled(state)) return null;
  const p = atPositionOf(d, state, employeeId);
  if (p === null) return null;
  return { available: p.balance.available,
    accrued: p.balance.accrual.accrued, claimed: p.balance.claimed,
    pending: p.balance.pending, nextDue: p.nextDue,
    links: airticketLinksFor(state, employeeId) };
}

/** Claims of a person that point at an existing request. */
export const airticketLinksFor = (s: AirticketSlice, employeeId: string)
  : AirticketLinkRow[] => s.atClaims
  .filter((c) => c.employeeId === employeeId && c.requestId !== null)
  .map((c) => ({ claimId: c.id, requestId: c.requestId ?? "",
    state: c.state }));

/** The claims that point at one request id. */
export const airticketClaimsForRequest = (s: AirticketSlice,
  requestId: string): AtClaim[] =>
  s.atClaims.filter((c) => c.requestId === requestId);

/** Who may see which person's allowance. IT sees none. */
export function atVisible(d: DemoData, s: Pick<DemoState, "role">):
  string[] {
  return s.role === "it" ? [] : visibleIds(d, s);
}

export const atIsFinance = (s: Pick<DemoState, "role" | "seatGrants">):
  boolean => s.role === "hr" || s.role === "gm" ||
  s.seatGrants.includes("finance_officer");

/** May this viewer take the next step of the claim? Never one's own. */
export function atMayAct(d: DemoData, s: AtView, c: AtClaim): boolean {
  if (s.readOnly || s.role === "it") return false;
  const me = personFor(d, s.role);
  if (c.employeeId === me) return false;
  const boss = s.role === "hr" || s.role === "gm";
  switch (c.state) {
    case "waiting-manager": return boss || (s.role === "manager" &&
      d.people.person(c.employeeId)?.approverId === me);
    case "waiting-hr": case "ready-to-book": return boss;
    case "waiting-finance": return atIsFinance(s);
    default: return false;
  }
}

/** Claims waiting for this viewer. */
export const atWaitingFor = (d: DemoData, s: AtView): AtClaim[] =>
  atEnabled(s) ? s.atClaims.filter((c) => atMayAct(d, s, c)) : [];

/** The claims this viewer may read. */
export function atClaimsVisible(d: DemoData, s: AtView): AtClaim[] {
  const ids = new Set(atVisible(d, s));
  return s.atClaims.filter((c) => ids.has(c.employeeId));
}
