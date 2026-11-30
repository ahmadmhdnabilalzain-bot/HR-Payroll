import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work in Sales invoicing. HR and the General manager do (one
 * prepares, the other signs off), and a finance seat whose grant lists
 * the Sales areas (nav/seats.ts). The IT manager, a manager, an
 * employee and the read-only board see nothing here: no customer, no
 * invoice, no amount.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

/** May the seat open the Sales pages and see what is in them? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  s.role !== "it" && (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.grants, "sales.invoices"));

/** May the seat enter, edit, issue and record? (The same seats.) */
export const mayWork = (s: Seat): boolean => mayView(s);

/** May the seat sign off? A different person from the preparer is
 * enforced by the reducer, not here. */
export const maySign = (s: Seat): boolean => mayView(s);
