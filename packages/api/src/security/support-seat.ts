import {
  SUPPORT_SCOPES,
  SUPPORT_WINDOW_MAX_DAYS,
  type SupportAccessLogEntry,
  type SupportScope,
  type SupportSeat,
  type SupportSeatStatus,
} from "@payroll/contract";

/**
 * Support seats: pure rules, with the clock passed in as `now` (epoch
 * ms). Nothing here reads the real time. A seat is live only between
 * its start and its end, and only until it is revoked. Pay is never
 * grantable (see `isPayRoute` in support-guard.ts).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const SUPPORT_WINDOW_MAX_MS = SUPPORT_WINDOW_MAX_DAYS * DAY_MS;
const REASON_MAX = 200;

/** The time fields statusOf reads. */
export type SeatWindow = Pick<SupportSeat, "fromMs" | "toMs" | "revokedAt">;

/** A grant request, after the id and the granting person are known. */
export interface SeatRequest {
  id: string;
  grantedBy: string;
  scopes: readonly string[];
  fromIso: string;
  toIso: string;
  reason: string;
  supportName: string;
  supportEmail: string;
}

export type GrantProblem =
  | "TIME_NOT_READABLE"
  | "WINDOW_NOT_FORWARD"
  | "WINDOW_TOO_LONG"
  | "NO_SCOPE"
  | "TOO_MANY_SCOPES"
  | "SCOPE_REPEATED"
  | "SCOPE_UNKNOWN"
  | "PAY_NOT_GRANTABLE"
  | "REASON_REQUIRED"
  | "HOLDER_REQUIRED"
  | "ID_REQUIRED";

export type GrantResult =
  | { ok: true; seat: SupportSeat }
  | { ok: false; problem: GrantProblem };

/** A word that is one of the grantable scopes (pay is not one). */
export function isScope(s: string): s is SupportScope {
  return (SUPPORT_SCOPES as readonly string[]).includes(s);
}

/** A scope word that names pay is refused before any other check. */
function namesPay(scope: string): boolean {
  return scope.toLowerCase().includes("pay");
}

/** The first problem with the scopes, or null when they are sound. */
function scopeProblem(scopes: readonly string[]): GrantProblem | null {
  if (scopes.length === 0) return "NO_SCOPE";
  if (scopes.length > SUPPORT_SCOPES.length) return "TOO_MANY_SCOPES";
  if (new Set(scopes).size !== scopes.length) return "SCOPE_REPEATED";
  for (const s of scopes) {
    if (namesPay(s)) return "PAY_NOT_GRANTABLE";
    if (!isScope(s)) return "SCOPE_UNKNOWN";
  }
  return null;
}

/**
 * The named support identity: a name, and the account email that must
 * make the request. The email is kept lower case so matching is exact.
 * Null when either is blank or the email has no "@" and a domain.
 */
export function holderOf(req: Pick<SeatRequest, "supportName"
  | "supportEmail">): { name: string; email: string } | null {
  const name = req.supportName.trim();
  const email = req.supportEmail.trim().toLowerCase();
  if (name === "" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return { name, email };
}

/** Start and end as epoch ms, or the problem when they are not times. */
function windowOf(req: SeatRequest): {
  fromMs: number; toMs: number } | GrantProblem {
  const fromMs = Date.parse(req.fromIso);
  const toMs = Date.parse(req.toIso);
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return "TIME_NOT_READABLE";
  return { fromMs, toMs };
}

/**
 * Validate a grant and build the seat. `now` gives the status the seat
 * has on the day it is made (scheduled, or active when it starts now).
 */
export function grantSeat(req: SeatRequest, now: number): GrantResult {
  if (req.id.trim() === "" || req.grantedBy.trim() === "") {
    return { ok: false, problem: "ID_REQUIRED" };
  }
  const reason = req.reason.trim();
  if (reason.length === 0 || reason.length > REASON_MAX) {
    return { ok: false, problem: "REASON_REQUIRED" };
  }
  const holder = holderOf(req);
  if (holder === null) return { ok: false, problem: "HOLDER_REQUIRED" };
  const scopeBad = scopeProblem(req.scopes);
  if (scopeBad !== null) return { ok: false, problem: scopeBad };
  const win = windowOf(req);
  if (typeof win === "string") return { ok: false, problem: win };
  if (win.toMs <= win.fromMs) {
    return { ok: false, problem: "WINDOW_NOT_FORWARD" };
  }
  if (win.toMs - win.fromMs > SUPPORT_WINDOW_MAX_MS) {
    return { ok: false, problem: "WINDOW_TOO_LONG" };
  }
  const scopes = req.scopes.filter(isScope);
  const base = { id: req.id, scopes,
    fromMs: win.fromMs, toMs: win.toMs, grantedBy: req.grantedBy,
    supportName: holder.name, supportEmail: holder.email,
    revokedAt: null };
  return { ok: true, seat: { ...base, status: statusOf(base, now) } };
}

/**
 * The seat's status at `now`. Auto-expiry: from `toMs` on the seat is
 * expired, with no action needed. A revoke wins over the dates.
 */
export function statusOf(seat: SeatWindow, now: number)
  : SupportSeatStatus {
  if (seat.revokedAt !== null) return "revoked";
  if (now >= seat.toMs) return "expired";
  if (now < seat.fromMs) return "scheduled";
  return "active";
}

/** Revoke now: effective at once. The first revoke time is kept. */
export function revokeSeat(seat: SupportSeat, now: number): SupportSeat {
  if (seat.revokedAt !== null) return seat;
  return { ...seat, revokedAt: now, status: "revoked" };
}

/** True only for an active seat that holds this scope. */
export function mayOpen(seat: SeatWindow & Pick<SupportSeat, "scopes">,
  scope: SupportScope, now: number): boolean {
  return statusOf(seat, now) === "active" && seat.scopes.includes(scope);
}

/** Append-only: returns a new log, never edits an earlier entry. */
export function recordAccess(log: readonly SupportAccessLogEntry[],
  entry: SupportAccessLogEntry): readonly SupportAccessLogEntry[] {
  return [...log, entry];
}
