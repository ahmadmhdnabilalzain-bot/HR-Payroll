import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work in Stock. HR and the General manager do. A finance seat
 * does the moment its grant lists the Stock areas (nav/seats.ts): the
 * check asks the grants themselves, so no seat is let in to a page the
 * route guard would turn away. The IT manager, a manager, an employee
 * and the chairman's read-only board see nothing here: no item cost, no
 * value.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

/** May the seat open the Stock pages and see what is in them? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.grants, "stock.items"));

/** May the seat add items and record movements? */
export const mayWork = (s: Seat): boolean => mayView(s);
