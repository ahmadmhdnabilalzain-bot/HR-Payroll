import type { DemoState } from "../demo/state";

/**
 * The port Subscriptions reaches Sales invoicing through (contract rule 3).
 * Finance never imports this module; this module never imports Sales. The
 * real port is set by wiring/subscriptions-sales.adapter.ts when the
 * registry builds. With no port (Sales invoicing removed) a contract
 * keeps its customer by name, no invoice draft is made, and nothing is
 * posted: the contract, its schedule and the insight tiles still work.
 */
export interface CustomerFact { id: string; name: string; nameAr: string }

/** What Subscriptions may read of one Sales invoice. */
export interface InvoiceFact {
  number: string;
  /** Signed off and issued (in the books). */
  issued: boolean;
  voided: boolean;
  date: string;
  /** The credit note's date when voided, else "". */
  voidDate: string;
  /** Net of the invoice's own lines, before VAT. */
  net: number;
  total: number;
  received: number;
}

export interface SalesPort {
  customers(s: DemoState): CustomerFact[];
  invoice(s: DemoState, id: string): InvoiceFact | null;
}

let port: SalesPort | null = null;

export const setSalesPort = (p: SalesPort | null): void => { port = p; };
export const salesPort = (): SalesPort | null => port;

/** Is Sales invoicing on, for this module? */
export const salesOn = (): boolean => port !== null;

export const customersOf = (s: DemoState): CustomerFact[] =>
  port === null ? [] : port.customers(s);

export const invoiceOf = (s: DemoState, id: string | null)
  : InvoiceFact | null => port === null || id === null ? null
  : port.invoice(s, id);
