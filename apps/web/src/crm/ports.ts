import type { CrmInvoiceDraft, CrmCustomer } from "./model";

/**
 * The ports CRM reaches other modules through (contract section 1,
 * rule 3). Each has a fallback that works when the other module is off,
 * so removing sales or stock never breaks CRM and finance never imports
 * CRM. Everything here is injectable and pure; the two `set...` calls
 * are for the controller to wire the real modules at merge.
 */
export interface CustomerIn {
  name: string; trn: string; companyId: string | null; by: string;
  on: string;
}

export interface InvoiceIn {
  customerId: string; quoteId: string; ref: string;
  lines: { description: string; qtyMilli: number; unit: number;
    discountBp: number }[];
  vatPercent: number;
  /** Total in fils, VAT included (from the engine). */
  total: number; by: string; on: string;
}

/** The sales module as CRM sees it. A real invoice is a DRAFT only. */
export interface SalesPort {
  available(): boolean;
  createCustomer(c: CustomerIn): { customerId: string };
  createInvoiceDraft(q: InvoiceIn): { invoiceId: string };
}

/** The stock module as CRM sees it: advice only, never a reservation. */
export interface StockPort {
  /** Whole units in stock for a quote line, or null when not stocked. */
  check(line: { offerType: string; description: string;
    qtyMilli: number }): { available: number } | null;
}

let sales: SalesPort | null = null;
let stock: StockPort | null = null;

export const setSalesPort = (p: SalesPort | null): void => { sales = p; };
export const setStockPort = (p: StockPort | null): void => { stock = p; };
export const salesPort = (): SalesPort | null => sales;
export const stockPort = (): StockPort | null => stock;

export interface ConvertIn {
  quoteId: string; ref: string; companyId: string | null;
  /** The customer already known for the company, or null. */
  knownCustomerId: string | null; name: string; trn: string;
  lines: InvoiceIn["lines"]; vatPercent: number; total: number;
  /** Ids the fallback uses (from the reducer's counters). */
  ids: { customer: string; draft: string };
  by: string; on: string;
}

export interface ConvertOut {
  customerId: string; invoiceDraftId: string;
  /** Kept in CRM state only when sales is off. */
  customer: CrmCustomer | null; draft: CrmInvoiceDraft | null;
  via: "sales" | "fallback";
}

/**
 * Turn an accepted quotation into a customer and a sales invoice DRAFT.
 * With sales on, both are made by the port and CRM keeps only the ids.
 * With sales off, CRM keeps a customer and a draft in its own state.
 * Nothing is issued and no journal is posted either way.
 */
export function convertQuote(i: ConvertIn, port: SalesPort | null):
  ConvertOut {
  const on = port !== null && port.available();
  const known = i.knownCustomerId;
  const cust = known !== null ? null : { name: i.name, trn: i.trn,
    companyId: i.companyId, by: i.by, on: i.on };
  if (on) {
    const customerId = known ?? port.createCustomer(cust!).customerId;
    const invoiceId = port.createInvoiceDraft({ customerId,
      quoteId: i.quoteId, ref: i.ref, lines: i.lines,
      vatPercent: i.vatPercent, total: i.total, by: i.by, on: i.on })
      .invoiceId;
    return { customerId, invoiceDraftId: invoiceId, customer: null,
      draft: null, via: "sales" };
  }
  const customer: CrmCustomer | null = known !== null ? null : {
    id: i.ids.customer, name: i.name, trn: i.trn,
    fromCompanyId: i.companyId, by: i.by, on: i.on };
  const customerId = known ?? i.ids.customer;
  return { customerId, invoiceDraftId: i.ids.draft, customer,
    draft: { id: i.ids.draft, customerId, quoteId: i.quoteId, ref: i.ref,
      total: i.total, by: i.by, on: i.on },
    via: "fallback" };
}

/** Stock advice for quote lines: nothing at all when stock is off. */
export function stockAdvice(lines: { offerType: string;
  description: string; qtyMilli: number }[], port: StockPort | null):
  ({ available: number; short: boolean } | null)[] {
  return lines.map((l) => {
    const r = port === null ? null : port.check(l);
    return r === null ? null : { available: r.available,
      short: r.available * 1000 < l.qtyMilli };
  });
}
