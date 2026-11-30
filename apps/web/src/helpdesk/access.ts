import type { GrantId } from "../nav/seats";

/**
 * Who may do what in the helpdesk. HR, the General manager and the grant
 * `service_manager` manage (queues, rules, articles, reports). The grant
 * `service_agent` works tickets. The IT manager works the staff queues
 * only (internal IT requests). Auditors and the chairman read. Everyone
 * else is a requester: they raise and follow their own requests (the
 * staff variant) and nothing else.
 */
export type DeskAccess = "manager" | "agent" | "it" | "read" | "requester";

export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

const has = (s: Seat, g: string): boolean =>
  (s.grants as readonly string[]).includes(g);

export function deskAccess(seat: Seat): DeskAccess {
  if (seat.readOnly) return "read";
  if (seat.role === "hr" || seat.role === "gm" ||
    has(seat, "service_manager")) return "manager";
  if (has(seat, "service_agent")) return "agent";
  if (seat.role === "it") return "it";
  return "requester";
}

export const mayWork = (a: DeskAccess): boolean =>
  a === "manager" || a === "agent" || a === "it";
export const mayManage = (a: DeskAccess): boolean => a === "manager";
/** May see the agents' pages (queues, reports). */
export const mayView = (a: DeskAccess): boolean =>
  a !== "requester";

/** May this seat open a ticket of this kind? The IT manager only works
 * staff tickets; the other agents work both. */
export const mayOpen = (a: DeskAccess, kind: "customer" | "staff"):
  boolean => a === "it" ? kind === "staff" : a !== "requester";
