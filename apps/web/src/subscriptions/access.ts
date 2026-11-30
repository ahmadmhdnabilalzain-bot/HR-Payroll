import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work in Subscriptions: HR and the General manager, and a
 * finance seat whose grant lists the Subscriptions areas (nav/seats.ts).
 * The IT manager, a manager, an employee and the read-only board see
 * nothing here: no customer, no contract, no amount.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

export const mayView = (s: Seat): boolean => !s.readOnly &&
  s.role !== "it" && (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.grants, "subscriptions.contracts"));

export const mayWork = (s: Seat): boolean => mayView(s);
