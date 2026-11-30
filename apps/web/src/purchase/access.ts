import type { PurchaseRole } from "@payroll/engine";
import { grantsOpen, type GrantId } from "../nav/seats";
import { seatOfState, type Seat } from "../payables/access";

/**
 * Who does what in Purchase. Three seats work it:
 * - the PURCHASING OFFICER (HR or the General manager in the demo, or a
 *   seat granted `purchase.orders`): quotes, orders, receipts;
 * - the DEPARTMENT HEAD (a line manager): raises requisitions for the
 *   cost centre and signs the first step of a route;
 * - the FINANCE OFFICER (a finance seat that lists `purchase.orders`):
 *   matches bills, hands them to Payables, signs the finance step.
 * The General manager signs the last step of a large purchase. Nobody
 * signs off their own request: the reducers enforce it. The IT manager,
 * an employee and a read-only board see nothing here. A finance seat
 * works it the moment nav/seats.ts lists the purchase ids for it (the
 * merge note in the module's LEDGER entry), as Payables did.
 */
export { seatOfState };
export type { Seat };

const finance = (s: Seat): boolean => grantsOpen(s.grants,
  "purchase.orders") && (s.grants as readonly GrantId[]).some((g) =>
  g === "finance_officer" || g === "accountant");

/** May the seat open the Purchase pages? */
export const mayView = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" || s.role === "manager" ||
    finance(s));

/** May the seat raise a requisition? */
export const mayRaise = mayView;

/** May the seat run quotes, orders and receipts? */
export const mayBuy = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" ||
    (grantsOpen(s.grants, "purchase.orders") && !finance(s)));

/** May the seat match a bill and hand it to Payables? */
export const mayMatch = (s: Seat): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" || finance(s));

/** May the seat change tolerances and sign-off routes? */
export const maySetUp = (s: Seat): boolean => !s.readOnly &&
  (s.role === "gm" || s.role === "hr");

/** The step of a route this seat signs, or null. */
export function signRole(s: Seat): PurchaseRole | null {
  if (s.readOnly) return null;
  if (s.role === "gm") return "gm";
  if (s.role === "manager") return "department-head";
  if (finance(s) && (s.grants as readonly GrantId[])
    .includes("finance_officer")) return "finance-officer";
  return null;
}
