import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work at the till. HR and the General manager do, with every
 * page. A manager may run the till and read the shifts and receipts,
 * within the discount limit that Setup gives managers. The employee, the
 * IT manager (no money) and the chairman's read-only board see nothing
 * here. Only the General manager changes the discount limits.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

/** May the seat open the till and the pages around it? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  s.role !== "it" && (s.role === "hr" || s.role === "gm" ||
    s.role === "manager" || grantsOpen(s.grants, "pos.till"));

/** May the seat sell, open and close a shift, void and take returns? */
export const mayWork = (s: Seat): boolean => mayView(s);

/** Products and the price list: HR and the General manager. */
export const mayPrice = (s: Seat): boolean => mayView(s) &&
  (s.role === "hr" || s.role === "gm");

/** May the seat read Setup (the limits and the VAT source)? */
export const maySetup = (s: Seat): boolean => mayPrice(s);

/** Only the General manager edits Setup. */
export const mayEditSetup = (s: Seat): boolean => mayView(s) &&
  s.role === "gm";

/** A manager or the General manager signs off a discount. */
export const maySignOff = (s: Seat): boolean => mayView(s) &&
  (s.role === "manager" || s.role === "gm");
