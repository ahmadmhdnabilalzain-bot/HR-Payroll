import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work in Budgets. HR and the General manager do (one prepares,
 * the other signs off), and a finance seat does the moment its grant
 * lists the Budgets areas (nav/seats.ts). The check asks the grants
 * themselves, so no seat is let in to a page the route guard would turn
 * away. The IT manager, a manager, an employee and the chairman's read
 * only board see nothing here: no budget, no figure.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

/** May the seat open the Budgets pages and see what is in them? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.grants, "budgets.plan"));

/** May the seat prepare budgets and give reasons? */
export const mayWork = (s: Seat): boolean => mayView(s);

/** May the seat sign off or decline? A different person from the maker
 * is enforced by the reducer, not here. */
export const maySign = (s: Seat): boolean => mayView(s);

/**
 * The view-pay-cost permission, as the ledger reads it: pay figures
 * (the pay-confidential accounts) are for HR and the General manager. A
 * finance seat sees company totals of other costs, never a pay line.
 */
export const mayViewPayCost = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");
