import type { Db } from "../db/db";

/**
 * The CRM reaches the sales module (customers, sales invoices) only
 * through this port (contract rule 3). `fallbackSalesPort` works when
 * the sales module is absent: it keeps the customer id on the CRM
 * company and the invoice DRAFT in `crm_invoice_drafts`. It never
 * posts anything. When the sales module is merged, the controller
 * passes its own port to `registerCrmRoutes`; nothing else changes.
 * Amounts are whole fils (the sales side converts at its edge).
 */
export interface DraftLine {
  description: string;
  qtyMilli: number;
  unit: number;
  discountBp: number;
  net: number;
}

export interface SalesPort {
  /** `sales`: the sales module made the records; else the fallback. */
  readonly name: "sales" | "crm-fallback";
  createCustomer(tx: Db, i: { companyId: string;
    crmCompanyId: string | null; name: string; trn: string; by: string;
    at: string; newId: () => string }): Promise<{ customerId: string }>;
  createInvoiceDraft(tx: Db, i: { companyId: string; quoteId: string;
    quoteRef: string; customerId: string; customerName: string;
    lines: DraftLine[]; net: number; vat: number; total: number;
    by: string; at: string; day: string; newId: () => string }):
    Promise<{ draftId: string }>;
}

export const fallbackSalesPort: SalesPort = {
  name: "crm-fallback",
  async createCustomer(_tx, i) {
    return { customerId: `crm-${i.crmCompanyId ?? i.newId()}` };
  },
  async createInvoiceDraft(tx, i) {
    const id = i.newId();
    await tx.query(
      `INSERT INTO crm_invoice_drafts (id, company_id, quote_id,
         customer_id, customer_name, lines, net, vat, total, by_user,
         on_day, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12)`,
      [id, i.companyId, i.quoteId, i.customerId, i.customerName,
        JSON.stringify(i.lines), i.net, i.vat, i.total, i.by, i.day,
        i.at]);
    return { draftId: id };
  },
};
