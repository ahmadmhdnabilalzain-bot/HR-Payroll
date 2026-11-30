import type { Quote, Rfq } from "./model";

/**
 * The demo's two requests for quotation, so the Quotes page is not
 * empty. Fictional, and like the rest of the purchase seed they post
 * nothing and ask no one to act:
 * - RFQ-0001 for the docking stations of REQ-0001: three suppliers
 *   quoted, the cheapest (Gulf Peak, AED 340 a unit) was awarded, and
 *   PO-0002 stands on it (`rfqId` in seed.ts).
 * - RFQ-0002 from scratch, still open: two suppliers invited, one
 *   quote in, nothing awarded.
 * Dates sit before the demo clock (27 Oct 2026); the quotes are valid
 * past it, so the comparison on the page is live.
 */
const BUYER = "emp-028";
const VALID = "2026-11-30";

const quote = (supplierId: string, leadDays: number, prices:
  Record<string, number>, note: string, on: string): Quote => ({
  supplierId, leadDays, validUntil: VALID, prices, note, by: BUYER, on });

export const SEED_RFQS: readonly Rfq[] = [
  { id: "rfq-s1", number: "RFQ-0001", reqId: "req-s1",
    title: "Docking stations for the operations floor",
    costCentre: "CC-130",
    lines: [{ id: "ln-s8", description: "Laptop docking station",
      qtyMilli: 10_000, estUnitFils: 34_000, account: "6110",
      itemId: null }],
    supplierIds: ["sup-s1", "sup-s2", "sup-s4"],
    quotes: [
      quote("sup-s1", 14, { "ln-s8": 34_000 }, "Delivery to the floor.",
        "2026-10-05"),
      quote("sup-s2", 10, { "ln-s8": 35_500 }, "", "2026-10-05"),
      quote("sup-s4", 21, { "ln-s8": 36_200 }, "", "2026-10-06"),
    ],
    state: "awarded", awardedTo: "sup-s1",
    awardReason: "", by: BUYER, on: "2026-10-04", decidedBy: BUYER,
    decidedOn: "2026-10-06" },
  { id: "rfq-s2", number: "RFQ-0002", reqId: null,
    title: "Floor cleaner for the cleaning store",
    costCentre: "CC-130",
    lines: [{ id: "ln-s9", description: "Floor cleaner, 5 litre can",
      qtyMilli: 24_000, estUnitFils: 3_500, account: "6110",
      itemId: null }],
    supplierIds: ["sup-s2", "sup-s3"],
    quotes: [quote("sup-s3", 7, { "ln-s9": 3_400 }, "Price per can.",
      "2026-10-26")],
    state: "open", awardedTo: null, awardReason: "", by: BUYER,
    on: "2026-10-25", decidedBy: null, decidedOn: null },
];
