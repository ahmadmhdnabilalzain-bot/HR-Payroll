import type { SalesPort } from "../crm/ports";

/**
 * The real SalesPort (task 27, crm <-> sales). CRM calls it inside its
 * own reducer, which has no access to any state and needs the ids at
 * once, so the port hands back deterministic MARKERS. The effect in
 * crm-sales-effect.ts swaps each marker for the real sales id in the
 * same dispatch. A marker never survives a dispatch.
 */
export const CUST_MARK = "crm-cust:";
export const INV_MARK = "crm-inv:";

export const isCustMark = (id: string | null): boolean =>
  id !== null && id.startsWith(CUST_MARK);
export const isInvMark = (id: string | null): boolean =>
  id !== null && id.startsWith(INV_MARK);

export const realSalesPort: SalesPort = {
  available: () => true,
  createCustomer: (c) => ({ customerId: CUST_MARK + (c.companyId ?? c.name) }),
  createInvoiceDraft: (q) => ({ invoiceId: INV_MARK + q.quoteId }),
};
