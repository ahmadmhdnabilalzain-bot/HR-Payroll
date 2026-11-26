import type { RouteDef } from "./route-def";
import { ACCOUNT_ROUTES } from "./routes-account";
import { DOCUMENT_ROUTES } from "./routes-documents";
import { HR_ROUTES } from "./routes-hr";
import { EXPENSE_ROUTES } from "./routes-expenses";
import { PAY_ROUTES } from "./routes-pay";
import { PEOPLE_ROUTES } from "./routes-people";
import { LEAVE_ATTENDANCE_ROUTES, TIME_ROUTES } from "./routes-time";
import { VAT_ROUTES } from "./routes-vat";

export type { Auth, Method, RouteDef } from "./route-def";
export { DOCUMENT_ROUTES };
export { LEAVE_ATTENDANCE_ROUTES, TIME_ROUTES } from "./routes-time";

/** Plan 3's and Plan 6's routes. */
export const CORE_ROUTES: readonly RouteDef[] = [
  ...ACCOUNT_ROUTES,
  ...PEOPLE_ROUTES,
  ...LEAVE_ATTENDANCE_ROUTES,
  ...PAY_ROUTES,
  ...EXPENSE_ROUTES,
];

export { HR_ROUTES, VAT_ROUTES };

/**
 * The route lists in order; each plan appends its own group, so a
 * merge touches one line here.
 */
export const ROUTE_GROUPS: readonly (readonly RouteDef[])[] = [
  CORE_ROUTES,
  HR_ROUTES,
  DOCUMENT_ROUTES,
  TIME_ROUTES,
  VAT_ROUTES,
];

/** Every HTTP route of the API. The server registers exactly these. */
export const ROUTES: readonly RouteDef[] = ROUTE_GROUPS.flat();

export function routeById(id: string): RouteDef {
  const r = ROUTES.find((x) => x.id === id);
  if (r === undefined) throw new Error(`unknown route id ${id}`);
  return r;
}
