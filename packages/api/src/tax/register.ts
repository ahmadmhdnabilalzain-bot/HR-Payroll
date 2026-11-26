import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerVatEmployeeExpenseRoutes } from
  "../routes/vat-employee-expense";
import { registerVatCtRoutes } from "../routes/vat-ct";
import { registerVatMatchRoutes } from "../routes/vat-einvoice-match";
import { registerVatEinvoiceRoutes } from "../routes/vat-einvoices";
import { registerVatReadinessRoutes } from
  "../routes/vat-einvoicing-readiness";
import { registerVatLedgerRoutes } from "../routes/vat-ledger";
import { registerVatReturnRoutes } from "../routes/vat-returns";
import { registerVatSetupRoutes } from "../routes/vat-setup";

/** Plan 12 routes (VAT_ROUTES), one call from `createApp`. */
export function registerTaxApp(app: App, deps: AppDeps): void {
  registerVatSetupRoutes(app, deps);
  registerVatLedgerRoutes(app, deps);
  registerVatEmployeeExpenseRoutes(app, deps);
  registerVatReturnRoutes(app, deps);
  registerVatCtRoutes(app, deps);
  registerVatReadinessRoutes(app, deps);
  registerVatEinvoiceRoutes(app, deps);
  registerVatMatchRoutes(app, deps);
}
