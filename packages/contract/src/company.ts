import { z } from "zod";
import { Email, EmployerId, Id, Name, RoutingCode } from "./primitives";

/**
 * The salary-file route of a tenant (tenant-configuration spec 2.5):
 * the same three names as `payroll.wps` in `@payroll/tenant` and
 * `WpsRoute` in the engine (a test pins all three lists). The contract
 * states no value as lawful; it carries the route the tenant set.
 */
export const WPS_ROUTES = ["required", "excluded", "unconfirmed"] as const;
export const WpsRoute = z.enum(WPS_ROUTES);
export type WpsRoute = z.infer<typeof WpsRoute>;

/**
 * The said-once fragment of the `unconfirmed` route (register SP01):
 * every string made for that route that names the route's rules carries
 * it. It claims nothing either way. The engine holds the same text (a
 * test pins both).
 */
export const ROUTE_NOT_CONFIRMED =
  "Whether the Wage Protection System applies to the company is not " +
  "confirmed; the company decides.";

export const WpsSettings = z.object({
  employerId: EmployerId.nullable(),
  bankRoutingCode: RoutingCode.nullable(),
});

export const Company = z.object({
  id: Id,
  name: Name,
  nameAr: z.string().max(200).nullable(),
  /** The tenant's salary-file route. */
  wpsRoute: WpsRoute,
  /**
   * `unset`: no one has chosen a route for this company yet, so
   * `wpsRoute` is the safe default (`required`), not a choice. `set`:
   * an owner chose it (or the company existed when routes began).
   */
  wpsRouteState: z.enum(["set", "unset"]),
  /**
   * The employer id and routing code of the file. `null` only when
   * `wpsRoute` is `excluded`: that route has no such settings.
   */
  wps: WpsSettings.nullable(),
});
export type Company = z.infer<typeof Company>;

export const CompanyUpdate = z.object({
  name: Name.optional(),
  nameAr: z.string().max(200).nullable().optional(),
  /** Refused when `wpsRoute` is `excluded`. */
  wps: WpsSettings.optional(),
});
export type CompanyUpdate = z.infer<typeof CompanyUpdate>;

/** An owner's choice of the salary-file route (an MFA session). */
export const WpsRouteUpdate = z.object({ route: WpsRoute });
export type WpsRouteUpdate = z.infer<typeof WpsRouteUpdate>;

export const SignupRequest = z.object({
  companyName: Name,
  email: Email,
  password: z.string().min(12).max(200),
  displayName: Name,
});
export type SignupRequest = z.infer<typeof SignupRequest>;
