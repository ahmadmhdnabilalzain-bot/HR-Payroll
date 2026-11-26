import type { AppDeps } from "../deps";
import { getReadiness, putReadiness } from "../einvoicing/readiness";
import { register, type App } from "../http/context";

/** Plan 12 Task 11: the e-invoicing readiness tracker. */
export function registerVatReadinessRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "getEinvoicingReadiness", getReadiness);
  register(app, deps, "putEinvoicingReadiness", putReadiness);
}
