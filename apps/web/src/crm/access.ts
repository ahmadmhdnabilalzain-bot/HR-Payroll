import type { GrantId } from "../nav/seats";

/**
 * Who may do what in CRM (interfaces doc, "The module"). HR and the
 * General manager, and the grant `sales_manager`, manage: they sign off
 * quotations, choose the template and reassign work. The grant
 * `sales_rep` works: creates, edits their own, sends quotations for
 * sign-off. The finance grants only read. A chairman or auditor board
 * (read-only), the IT manager, managers and employees without a grant
 * see the wall. Amounts are masked for IT by <Money/>.
 */
export type CrmAccess = "manager" | "rep" | "read" | "none";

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

export function crmAccess(seat: Seat): CrmAccess {
  if (seat.readOnly || seat.role === "it") return "none";
  if (seat.role === "hr" || seat.role === "gm" ||
    has(seat, "sales_manager")) return "manager";
  if (has(seat, "sales_rep")) return "rep";
  if (has(seat, "finance_officer") || has(seat, "accountant")) {
    return "read";
  }
  return "none";
}

export const mayWork = (a: CrmAccess): boolean =>
  a === "manager" || a === "rep";
export const mayManage = (a: CrmAccess): boolean => a === "manager";
export const mayView = (a: CrmAccess): boolean => a !== "none";

/** May this person change a record owned by `owner`? A manager may
 * change any; a rep only their own. */
export const mayEdit = (a: CrmAccess, by: string, owner: string):
  boolean => a === "manager" || (a === "rep" && owner === by);
