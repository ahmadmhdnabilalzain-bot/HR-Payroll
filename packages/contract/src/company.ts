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
   * The employer id and routing code of the WPS file. `null` unless
   * `wpsRoute` is `required`: no other route has these settings.
   */
  wps: WpsSettings.nullable(),
});
export type Company = z.infer<typeof Company>;

export const CompanyUpdate = z.object({
  name: Name.optional(),
  nameAr: z.string().max(200).nullable().optional(),
  /** Refused unless `wpsRoute` is `required`. */
  wps: WpsSettings.optional(),
});
export type CompanyUpdate = z.infer<typeof CompanyUpdate>;

export const SignupRequest = z.object({
  companyName: Name,
  email: Email,
  password: z.string().min(12).max(200),
  displayName: Name,
});
export type SignupRequest = z.infer<typeof SignupRequest>;
