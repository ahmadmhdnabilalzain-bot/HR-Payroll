import { grantsOpen, type GrantId } from "../nav/seats";

/**
 * Who may work in the fixed asset register. HR and the General manager
 * do (one prepares, the other signs off). A finance seat does the
 * moment its grant lists the Fixed assets areas (nav/seats.ts). The IT
 * manager, a manager, an employee and the chairman's read-only board
 * see nothing here: no asset, no amount.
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
  (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.grants, "assets.register"));

export const mayWork = mayView;
export const maySign = mayView;
