import type { ProFlag } from "@payroll/contract";

/**
 * Pure: what looks wrong on an invoice (LEDGER 24df step 5). An
 * invoice is matched to the quotation and to the payment. Nothing here
 * blocks the invoice; HR sees the flags and decides.
 *
 * - different-total: the invoice total is not the quotation's total.
 * - duplicate-invoice: the case already has an invoice, or the same
 *   invoice number was used before in this company.
 * - different-from-payment: money was paid and the invoice total is
 *   not the amount paid.
 */
export interface MatchInput {
  invoiceTotal: bigint;
  quotationTotal: bigint | null;
  paidTotal: bigint | null;
  duplicate: boolean;
}

export function invoiceFlags(m: MatchInput): ProFlag[] {
  const out: ProFlag[] = [];
  if (m.quotationTotal !== null && m.invoiceTotal !== m.quotationTotal) {
    out.push("different-total");
  }
  if (m.duplicate) out.push("duplicate-invoice");
  if (m.paidTotal !== null && m.invoiceTotal !== m.paidTotal) {
    out.push("different-from-payment");
  }
  return out;
}

/** An invoice number, compared without case or surrounding space. */
export const invoiceKey = (n: string): string => n.trim().toLowerCase();
