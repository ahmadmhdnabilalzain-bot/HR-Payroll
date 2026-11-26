/** Document bodies of the VAT tests (Q3 2026 dates). */
export function sale(cat: string, over: Record<string, unknown> = {}) {
  return { direction: "sale", kind: "tax-invoice", documentNumber: "S-1",
    issueDate: "2026-08-10", counterpartyName: "Buyer LLC",
    counterpartyTrn: "100000000000011", categoryId: cat, emirate: "DU",
    net: "1000.00", vat: "50.00", claimedVat: null, ...over };
}

export function purchase(cat: string, over: Record<string, unknown> = {}) {
  return { direction: "purchase", kind: "tax-invoice",
    documentNumber: "P-1", issueDate: "2026-08-12",
    counterpartyName: "Supplier LLC", counterpartyTrn: "100000000000029",
    categoryId: cat, emirate: null, net: "100.00", vat: "5.00",
    claimedVat: null, ...over };
}
