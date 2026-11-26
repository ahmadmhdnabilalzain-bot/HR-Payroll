import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerVatSetupRoutes } from "../routes/vat-setup";

/** Plan 12 routes (VAT_ROUTES), one call from `createApp`. */
export function registerTaxApp(app: App, deps: AppDeps): void {
  registerVatSetupRoutes(app, deps);
}
