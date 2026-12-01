import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerIpAllowListRoutes } from "./security-ip";
import { registerSignInCodeRoutes } from "./security-sign-in-code";
import { registerSupportSeatRoutes } from "./security-support";

/** B1 security controls: IP allow-list, mobile-code sign-in, support seats.
 * Each feature registers its own routes; all are off until switched on. */
export function registerSecurityRoutes(app: App, deps: AppDeps): void {
  registerIpAllowListRoutes(app, deps);
  registerSignInCodeRoutes(app, deps);
  registerSupportSeatRoutes(app, deps);
}
