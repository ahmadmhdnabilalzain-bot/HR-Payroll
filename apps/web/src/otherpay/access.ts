import { grantsOpen, type GrantId } from "../nav/seats";
import { seatOfSession } from "../payrun/flow/model";
import type { Seat } from "../payrun/flow/chain";

/**
 * Who may open Other payments. HR and the General Manager do, and the
 * Finance officer seat does once its grant lists the area (nav/seats.ts).
 * The IT manager, a manager, an employee and the chairman's read-only
 * board see nothing here: no payment, no amount. The Finance seat sees
 * the type, the reason and the amount, not the person's name: it checks
 * a payment, it does not read anyone's pay.
 */
export interface Session {
  role: string;
  seatGrants: readonly GrantId[];
  readOnly: boolean;
}

export const AREA = "otherpay.list";

export const seatOf = (s: Session): Seat | null => seatOfSession(s);

/** May the seat open the pages and see what is in them? */
export const mayView = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" || grantsOpen(s.seatGrants, AREA));

/** May the seat read the name of the person paid? */
export const seesNames = (s: Session): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm");
