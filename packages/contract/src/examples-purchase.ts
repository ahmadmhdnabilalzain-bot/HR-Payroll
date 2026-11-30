/** Fictional purchase examples (task 17). Amounts in fils. */
const ID = "7b1e0f84-0000-4000-8000-000000000c01";
const SUP = "7b1e0f84-0000-4000-8000-000000000c02";
const BY = "7b1e0f84-0000-4000-8000-000000000c03";
const LINE = "7b1e0f84-0000-4000-8000-000000000c04";
const ON = "2026-11-30";

const want = { id: LINE, description: "Office chairs", qtyMilli: 4000,
  estUnitFils: 45_000, account: "6670", itemId: null };
const sign = { role: "department-head", by: BY, on: ON,
  verdict: "sign-off", reason: "" };
const terms = { payDays: 30, deliveryDate: "2026-12-10",
  deliverTo: "Head office", notes: "" };
const orderLine = { id: LINE, description: "Office chairs",
  qtyMilli: 4000, unitFils: 45_000, taxCode: "SR", account: "6670",
  itemId: null };

const matchResult = {
  status: "within-tolerance",
  lines: [{ orderLineId: "L1", status: "within-tolerance",
    flags: ["price-up"], qtyVarianceMilli: 0, priceVarianceFils: 100,
    netVarianceFils: 400, netBilled: 180_400, netAtOrder: 180_000 }],
  netBilled: 180_400, netAtOrder: 180_000, netVarianceFils: 400,
};

export const PURCHASE_REQUISITION_EXAMPLE = {
  id: ID, number: "REQ-0001", title: "Chairs for the new office",
  costCentre: "ops", neededBy: "2026-12-15", lines: [want],
  state: "signed-off", route: ["department-head"], signs: [sign],
  note: "", by: SUP, on: ON, submittedBy: SUP,
};

export const PURCHASE_RFQ_EXAMPLE = {
  id: ID, number: "RFQ-0001", reqId: ID, title: "Office chairs",
  costCentre: "ops", lines: [want], supplierIds: [SUP],
  quotes: [{ supplierId: SUP, leadDays: 7, validUntil: "2026-12-31",
    prices: { [LINE]: 45_000 }, note: "", by: BY, on: ON }],
  state: "awarded", awardedTo: SUP, awardReason: "Lowest complete quote",
  by: BY, on: ON, decidedBy: BY, decidedOn: ON,
};

export const PURCHASE_ORDER_EXAMPLE = {
  id: ID, number: "PO-0001", version: 2, supplierId: SUP, reqId: ID,
  rfqId: ID, costCentre: "ops", lines: [orderLine], terms,
  state: "sent", route: ["department-head", "finance-officer"],
  signs: [sign, { ...sign, role: "finance-officer" }],
  versions: [{ version: 1, lines: [orderLine], terms,
    reason: "Delivery date moved", by: BY, on: ON }],
  by: BY, on: ON, submittedBy: BY, sentOn: ON, closedOn: null,
  closeReason: "", totals: { net: 180_000, vat: 9000, gross: 189_000 },
};

export const PURCHASE_RECEIPT_EXAMPLE = {
  id: ID, number: "GRN-0001", orderId: ID, date: ON,
  lines: [{ orderLineId: LINE, qtyMilli: 4000 }],
  deliveryNote: "DN-5521", note: "", by: BY, on: ON,
};

export const PURCHASE_BILL_MATCH_EXAMPLE = {
  id: ID, number: "PI-0001", orderId: ID, supplierRef: "INV-77",
  issueDate: ON, dueDate: "2026-12-30",
  lines: [{ orderLineId: LINE, qtyMilli: 4000, unitFils: 45_100 }],
  state: "entered", exceptionReason: "", billId: null, by: BY, on: ON,
  handedBy: null, handedOn: null, match: matchResult,
};

export const PURCHASE_MATCH_REQUEST_EXAMPLE = {
  lines: [{ orderLineId: "L1", orderUnit: 45_000, receivedMilli: 4000,
    billedBeforeMilli: 0, billedMilli: 4000, billedUnit: 45_100 }],
  tolerances: { qtyBp: 200, priceBp: 100, absFils: 500 },
};

export const PURCHASE_QUOTE_REQUEST_EXAMPLE = {
  lines: [{ id: "L1", qtyMilli: 4000 }],
  quotes: [
    { supplierId: "S1", leadDays: 7, validUntil: "2026-12-31",
      prices: { L1: 45_000 } },
    { supplierId: "S2", leadDays: 3, validUntil: "2026-12-31",
      prices: { L1: 47_500 } },
  ],
  asOf: ON,
};

export const PURCHASE_ROUTE_REQUEST_EXAMPLE = {
  amountFils: 1_000_000, costCentre: "ops",
  rules: [{ costCentre: "*", tiers: [
    { upToFils: 500_000, steps: ["department-head"] },
    { upToFils: null, steps: ["department-head", "finance-officer"] },
  ] }],
};

/** One valid example per purchase response schema. */
export const PURCHASE_EXAMPLES: Record<string, unknown> = {
  PurchaseMatchResult: matchResult,
  PurchaseQuoteComparison: {
    quotes: [
      { supplierId: "S1", lines: [{ lineId: "L1", unitFils: 45_000,
        net: 180_000, best: true }], complete: true, expired: false,
      netTotal: 180_000, leadDays: 7, rank: 1, savingFils: 10_000 },
      { supplierId: "S2", lines: [{ lineId: "L1", unitFils: 47_500,
        net: 190_000, best: false }], complete: true, expired: false,
      netTotal: 190_000, leadDays: 3, rank: 2, savingFils: 0 },
    ],
    recommendedId: "S1", bestByLine: { L1: "S1" },
  },
  PurchaseRouteResult: { steps: ["department-head", "finance-officer"] },
};
