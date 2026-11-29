import { WPS_ROUTES, type WpsRoute } from "@payroll/engine";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/**
 * The tenant's salary-file route (spec 2.5), read from its profile. A
 * company with no profile row is `required`, the value migration 2010
 * gives every existing company. A stored value this code does not know
 * is a loud error (never a quiet fallback): the CHECK of migration 2013
 * makes it impossible unless the lists drift apart, which a test pins.
 */
export async function wpsRouteOf(tx: Db, companyId: string):
  Promise<WpsRoute> {
  const [row] = await tx.query<{ wps_route: string }>(
    "SELECT wps_route FROM tenant_profile WHERE company_id = $1",
    [companyId]);
  if (row === undefined) return "required";
  const known = WPS_ROUTES.find((r) => r === row.wps_route);
  if (known === undefined) {
    throw new Error(`unknown salary-file route "${row.wps_route}"`);
  }
  return known;
}

/**
 * The route a request needs. `NOT_FOUND` for any other, with no reason:
 * the API does not say which route a tenant has chosen or why a path is
 * missing for it.
 */
export async function requireRoute(tx: Db, companyId: string,
  want: "required" | "not-required"): Promise<WpsRoute> {
  const route = await wpsRouteOf(tx, companyId);
  if ((route === "required") !== (want === "required")) {
    throw new ApiError("NOT_FOUND");
  }
  return route;
}
