import type { AppDeps } from "../deps";
import { getEinvoice, listEinvoices } from "../einvoicing/einvoice-read";
import { syncInbound } from "../einvoicing/inbound";
import { createOutbound } from "../einvoicing/outbound";
import { sendOutbound } from "../einvoicing/outbound-send";
import { register, type App } from "../http/context";

/** Plan 12 Task 12: e-invoices through the provider port. */
export function registerVatEinvoiceRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listEinvoices", listEinvoices);
  register(app, deps, "createOutboundEinvoice", createOutbound);
  register(app, deps, "getEinvoice", getEinvoice);
  register(app, deps, "sendEinvoice", sendOutbound);
  register(app, deps, "syncEinvoices", syncInbound);
}
