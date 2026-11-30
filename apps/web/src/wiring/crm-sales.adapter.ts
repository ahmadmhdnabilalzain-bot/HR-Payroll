import { setSalesPort } from "../crm/ports";
import type { Adapter } from "./adapter";
import { crmSalesEffect } from "./crm-sales-effect";
import { realSalesPort } from "./crm-sales-port";

/**
 * crm <-> sales (task 27). A won quotation becomes a sales CUSTOMER
 * (the known one when the CRM account has it) and a sales invoice DRAFT:
 * never issued, no journal. The port gives markers, the effect makes
 * the real records and writes the ids back to the quote and account.
 * The helpers in crm-sales-link.ts read the CRM account of a customer.
 */
export const adapter: Adapter = {
  id: "crm-sales",
  install: () => setSalesPort(realSalesPort),
  uninstall: () => setSalesPort(null),
  effects: [crmSalesEffect],
};
