/**
 * The outgoing invoices the demo lists. Fictional parties and amounts in
 * whole fils; nothing here is a real company or a real tax number.
 */
import type { ExchangeInvoice } from "./model";

const SELLER = { name: "Sample Seller LLC", trn: "100000000000003" };

export const OUTBOX: readonly ExchangeInvoice[] = [
  { number: "INV-0001", issueDate: "2026-11-30", seller: SELLER,
    buyer: { name: "Sample Buyer One LLC", trn: "100000000000011" },
    lines: [{ description: "Consulting, November", net: 100000,
      vat: 5000 }] },
  { number: "INV-0002", issueDate: "2026-11-30", seller: SELLER,
    buyer: { name: "Sample Buyer Two LLC", trn: "100000000000028" },
    lines: [{ description: "Training day", net: 65000, vat: 3250 }] },
  { number: "INV-0003", issueDate: "2026-11-30", seller: SELLER,
    buyer: { name: "Sample Buyer Three LLC", trn: "" },
    lines: [{ description: "Site visit", net: 24000, vat: 1200 }] },
  { number: "INV-0004", issueDate: "2026-11-30", seller: SELLER,
    buyer: { name: "Sample Buyer Four LLC", trn: "100000000000036" },
    lines: [
      { description: "Software licence", net: 42000, vat: 2100 },
      { description: "Support, one month", net: 8000, vat: 400 },
    ] },
];

/** The invoice with this number, or undefined. */
export function invoiceNumbered(number: string): ExchangeInvoice | undefined {
  return OUTBOX.find((x) => x.number === number);
}
