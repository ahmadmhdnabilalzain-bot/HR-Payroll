import { grantsOpen, type GrantId } from "../nav/seats";
import { seatOfSession } from "../payrun/flow/model";
import type { Seat } from "../payrun/flow/chain";

/**
 * Who may open leave salary in advance. Anyone but the IT manager may
 * ask for their own and read their own (the IT manager sees no pay).
 * HR and the General Manager read every request; the Finance seat
 * reads the amounts and the dates, not the person's name, once its
 * grant lists the area (nav/seats.ts). The chairman's read-only board
 * sees nothing here.
 */
export interface Session {
  role: string;
  seatGrants: readonly GrantId[];
  readOnly: boolean;
}

export const AREA = "leaveadv.list";

export const seatOf = (s: Session): Seat | null => seatOfSession(s);

export const mayAsk = (s: Session): boolean =>
  !s.readOnly && s.role !== "it";

/** HR, the General Manager and the Finance seat work the requests. */
export const mayWork = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" || grantsOpen(s.seatGrants, AREA));

export const seesNames = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");
