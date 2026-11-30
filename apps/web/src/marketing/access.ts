import type { GrantId } from "../nav/seats";

/**
 * Who may do what in Marketing. HR, the General manager and the grant
 * `marketing_manager` manage: they sign off campaigns, run sends and
 * change segments and forms. The grant `marketing_exec` works: writes
 * campaigns, templates, links, events and content, and sends a campaign
 * for sign-off; never signs off one. The finance grants only read
 * (spend and cost per lead). A chairman or auditor board (read only),
 * the IT manager and everyone else see the wall.
 */
export type MktAccess = "manager" | "exec" | "read" | "none";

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

export function mktAccess(seat: Seat): MktAccess {
  if (seat.readOnly || seat.role === "it") return "none";
  if (seat.role === "hr" || seat.role === "gm" ||
    has(seat, "marketing_manager")) return "manager";
  if (has(seat, "marketing_exec")) return "exec";
  if (has(seat, "finance_officer") || has(seat, "accountant") ||
    has(seat, "sales_manager")) return "read";
  return "none";
}

export const mayWork = (a: MktAccess): boolean =>
  a === "manager" || a === "exec";
export const mayManage = (a: MktAccess): boolean => a === "manager";
export const mayView = (a: MktAccess): boolean => a !== "none";

/** May this person change a record owned by `owner`? A manager any;
 * an exec only their own. */
export const mayEdit = (a: MktAccess, by: string, owner: string):
  boolean => a === "manager" || (a === "exec" && owner === by);
