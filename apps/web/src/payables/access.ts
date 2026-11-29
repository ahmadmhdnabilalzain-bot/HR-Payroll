import type { GrantId } from "../nav/seats";

/**
 * Who may work in Payables. HR and the General manager do (one enters,
 * the other signs off); so do the finance seats once the grants list
 * the areas (nav/seats.ts, the merge note in LEDGER 24ax). The IT
 * manager, a manager, an employee and the chairman's read-only board
 * see nothing here: no supplier, no bill, no amount.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

const FINANCE: readonly GrantId[] = ["finance_officer", "accountant"];

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

/** May the seat open the Payables pages and see what is in them? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" ||
    s.grants.some((g) => FINANCE.includes(g)));

/** May the seat enter, edit and send things for sign-off? */
export const mayWork = (s: Seat): boolean => mayView(s);

/** May the seat sign off or decline? A different person from the maker
 * is enforced by the reducer, not here. */
export const maySign = (s: Seat): boolean => mayView(s);
