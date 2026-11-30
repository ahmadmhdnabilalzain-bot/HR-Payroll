import type { GrantId } from "../nav/seats";
import type { Contract } from "./model";

/**
 * Who may do what in Contracts. HR and the General manager do everything
 * and see every contract, including the employee-related ones. A line
 * manager reads only the contracts they own, never an employee-related
 * one. An employee, the IT manager, a finance seat and the chairman's
 * read-only board see the wall: contracts carry parties and values that
 * are not theirs to read.
 */
export interface Seat {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  grants: readonly GrantId[];
  readOnly: boolean;
}

export type Access = "full" | "own" | "none";

export const seatOfState = (s: { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean }): Seat =>
  ({ role: s.role, grants: s.seatGrants, readOnly: s.readOnly });

export function accessOf(seat: Seat): Access {
  if (seat.readOnly) return "none";
  if (seat.role === "hr" || seat.role === "gm") return "full";
  return seat.role === "manager" ? "own" : "none";
}

/** May the seat open the Contracts pages at all? */
export const mayView = (seat: Seat): boolean => accessOf(seat) !== "none";

/** May the seat create, change, send or sign off? */
export const mayWork = (seat: Seat): boolean => accessOf(seat) === "full";

/** May this person read this contract? */
export function mayRead(seat: Seat, me: string, c: Contract): boolean {
  const a = accessOf(seat);
  if (a === "full") return true;
  return a === "own" && c.ownerId === me && c.kind !== "employee";
}
