import { z } from "zod";
import { Id, IsoDate, listOf, text } from "./primitives";

/**
 * Wire types for purchase (task 17, commercial modules contract rule
 * 7): requisitions, requests for quotation, purchase orders, goods
 * receipts and the supplier bills matched against them, plus the three
 * stateless calculations (match, quote comparison, sign-off route) the
 * engine answers. Money is whole fils in a safe integer, quantities are
 * whole thousandths of a unit ("milli"), rates are basis points. A
 * decision is a sign-off or a decline, never anything else.
 */

/** Whole fils, never negative, a safe integer. */
export const PurFils = z.number().int().min(0)
  .max(Number.MAX_SAFE_INTEGER);
/** A difference (fils or milli): either sign, a safe integer. */
export const PurSigned = z.number().int()
  .min(Number.MIN_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
/** Whole thousandths of a unit (2.5 units = 2500). */
export const PurMilli = z.number().int().min(0)
  .max(Number.MAX_SAFE_INTEGER);
/** Basis points (100 = 1 per cent), up to 1000 per cent. */
export const PurBp = z.number().int().min(0).max(100_000);
/** A line key inside one request (any short text). */
export const PurLineKey = text(1, 64);
/** A cost centre id, or "*" for every other centre. */
export const PurCostCentre = text(1, 64);
const Account = z.string().regex(/^[0-9]{4}$/);

export const PurchaseRole = z.enum(["department-head", "finance-officer",
  "gm"]);
export type PurchaseRole = z.infer<typeof PurchaseRole>;

export const PurchaseAmounts = z.object({
  net: PurFils, vat: PurFils, gross: PurFils,
});

/** One rung of a sign-off route: up to an amount, who must sign. */
export const PurchaseRouteTier = z.object({
  upToFils: PurFils.nullable(),
  steps: z.array(PurchaseRole).max(10),
});
export const PurchaseRouteRule = z.object({
  costCentre: PurCostCentre,
  tiers: z.array(PurchaseRouteTier).max(20),
});

export const PurchaseTolerances = z.object({
  qtyBp: PurBp, priceBp: PurBp, absFils: PurFils,
});

export const PurchaseSettings = z.object({
  tolerances: PurchaseTolerances,
  /** Receiving more than this over the ordered quantity is refused. */
  overReceiptBp: PurBp,
  routes: z.array(PurchaseRouteRule).max(200),
});

/** One sign-off step taken (or declined). */
export const PurchaseSignature = z.object({
  role: PurchaseRole,
  by: Id,
  on: IsoDate,
  verdict: z.enum(["sign-off", "decline"]),
  reason: text(0, 300),
});

/** A line as typed on a requisition or an RFQ. */
export const PurchaseWantLine = z.object({
  id: Id,
  description: text(1, 300),
  qtyMilli: PurMilli,
  estUnitFils: PurFils,
  account: Account,
  itemId: Id.nullable(),
});

export const PurchaseRequisition = z.object({
  id: Id,
  number: text(1, 30),
  title: text(1, 200),
  costCentre: PurCostCentre,
  neededBy: IsoDate,
  lines: z.array(PurchaseWantLine).min(1).max(200),
  state: z.enum(["draft", "waiting", "signed-off", "declined"]),
  route: z.array(PurchaseRole),
  signs: z.array(PurchaseSignature),
  note: text(0, 1000),
  by: Id,
  on: IsoDate,
  submittedBy: Id.nullable(),
});
export const PurchaseRequisitionList = listOf(PurchaseRequisition);

export const PurchaseQuote = z.object({
  supplierId: Id,
  leadDays: z.number().int().min(0).max(3650),
  validUntil: IsoDate,
  /** Unit price in fils per RFQ line id; null: not quoted. */
  prices: z.record(z.string().min(1).max(64), PurFils.nullable()),
  note: text(0, 1000),
  by: Id,
  on: IsoDate,
});

export const PurchaseRfq = z.object({
  id: Id,
  number: text(1, 30),
  reqId: Id.nullable(),
  title: text(1, 200),
  costCentre: PurCostCentre,
  lines: z.array(PurchaseWantLine).min(1).max(200),
  supplierIds: z.array(Id).max(50),
  quotes: z.array(PurchaseQuote).max(50),
  state: z.enum(["open", "awarded", "cancelled"]),
  awardedTo: Id.nullable(),
  awardReason: text(0, 1000),
  by: Id,
  on: IsoDate,
  decidedBy: Id.nullable(),
  decidedOn: IsoDate.nullable(),
});
export const PurchaseRfqList = listOf(PurchaseRfq);

export const PurchaseOrderLine = z.object({
  id: Id,
  description: text(1, 300),
  qtyMilli: PurMilli,
  unitFils: PurFils,
  taxCode: z.enum(["SR", "ZR", "EX", "OOS"]),
  account: Account,
  itemId: Id.nullable(),
});

export const PurchaseOrderTerms = z.object({
  payDays: z.number().int().min(0).max(365),
  deliveryDate: IsoDate,
  deliverTo: text(0, 300),
  notes: text(0, 1000),
});

/** An earlier version of an order, kept when it is revised. */
export const PurchaseOrderVersion = z.object({
  version: z.number().int().min(1),
  lines: z.array(PurchaseOrderLine).max(200),
  terms: PurchaseOrderTerms,
  reason: text(1, 300),
  by: Id,
  on: IsoDate,
});

export const PurchaseOrder = z.object({
  id: Id,
  number: text(1, 30),
  version: z.number().int().min(1),
  supplierId: Id,
  reqId: Id.nullable(),
  rfqId: Id.nullable(),
  costCentre: PurCostCentre,
  lines: z.array(PurchaseOrderLine).min(1).max(200),
  terms: PurchaseOrderTerms,
  state: z.enum(["draft", "waiting", "signed-off", "sent", "closed",
    "cancelled"]),
  route: z.array(PurchaseRole),
  signs: z.array(PurchaseSignature),
  versions: z.array(PurchaseOrderVersion),
  by: Id,
  on: IsoDate,
  submittedBy: Id.nullable(),
  sentOn: IsoDate.nullable(),
  closedOn: IsoDate.nullable(),
  closeReason: text(0, 300),
  totals: PurchaseAmounts.optional(),
});
export const PurchaseOrderList = listOf(PurchaseOrder);

export const PurchaseGoodsReceipt = z.object({
  id: Id,
  number: text(1, 30),
  orderId: Id,
  date: IsoDate,
  lines: z.array(z.object({ orderLineId: Id, qtyMilli: PurMilli }))
    .min(1).max(200),
  deliveryNote: text(0, 100),
  note: text(0, 1000),
  by: Id,
  on: IsoDate,
});
export const PurchaseGoodsReceiptList = listOf(PurchaseGoodsReceipt);

// ---- the stateless calculations ----------------------------------

export const PurchaseMatchFlag = z.enum(["not-received", "over-billed",
  "price-up", "price-down"]);
export const PurchaseMatchStatus = z.enum(["matched", "within-tolerance",
  "mismatch"]);

export const PurchaseMatchLineIn = z.object({
  orderLineId: PurLineKey,
  orderUnit: PurFils,
  receivedMilli: PurMilli,
  billedBeforeMilli: PurMilli,
  billedMilli: PurMilli,
  billedUnit: PurFils,
});
export const PurchaseMatchRequest = z.object({
  lines: z.array(PurchaseMatchLineIn).max(500),
  tolerances: PurchaseTolerances,
});

export const PurchaseMatchLineOut = z.object({
  orderLineId: PurLineKey,
  status: PurchaseMatchStatus,
  flags: z.array(PurchaseMatchFlag),
  qtyVarianceMilli: PurSigned,
  priceVarianceFils: PurSigned,
  netVarianceFils: PurSigned,
  netBilled: PurFils,
  netAtOrder: PurFils,
});
export const PurchaseMatchResult = z.object({
  status: PurchaseMatchStatus,
  lines: z.array(PurchaseMatchLineOut),
  netBilled: PurFils,
  netAtOrder: PurFils,
  netVarianceFils: PurSigned,
});

/** A supplier bill as matched here, with the result of its match. */
export const PurchaseBillMatch = z.object({
  id: Id,
  number: text(1, 30),
  orderId: Id,
  supplierRef: text(1, 60),
  issueDate: IsoDate,
  dueDate: IsoDate,
  lines: z.array(z.object({ orderLineId: Id, qtyMilli: PurMilli,
    unitFils: PurFils })).min(1).max(200),
  state: z.enum(["entered", "handed-off"]),
  exceptionReason: text(0, 300),
  billId: Id.nullable(),
  by: Id,
  on: IsoDate,
  handedBy: Id.nullable(),
  handedOn: IsoDate.nullable(),
  match: PurchaseMatchResult,
});
export const PurchaseBillMatchList = listOf(PurchaseBillMatch);

export const PurchaseQuoteIn = z.object({
  supplierId: PurLineKey,
  leadDays: z.number().int().min(0).max(3650),
  validUntil: IsoDate,
  prices: z.record(z.string().min(1).max(64), PurFils.nullable()),
});
export const PurchaseQuoteCompareRequest = z.object({
  lines: z.array(z.object({ id: PurLineKey, qtyMilli: PurMilli }))
    .max(200),
  quotes: z.array(PurchaseQuoteIn).max(50),
  asOf: IsoDate,
});

export const PurchaseQuoteOut = z.object({
  supplierId: PurLineKey,
  lines: z.array(z.object({
    lineId: PurLineKey,
    unitFils: PurFils.nullable(),
    net: PurFils.nullable(),
    best: z.boolean(),
  })),
  complete: z.boolean(),
  expired: z.boolean(),
  netTotal: PurFils,
  leadDays: z.number().int().min(0),
  rank: z.number().int().min(1).nullable(),
  savingFils: PurFils,
});
export const PurchaseQuoteComparison = z.object({
  quotes: z.array(PurchaseQuoteOut),
  recommendedId: PurLineKey.nullable(),
  bestByLine: z.record(z.string(), PurLineKey.nullable()),
});

export const PurchaseRouteRequest = z.object({
  amountFils: PurFils,
  costCentre: PurCostCentre,
  rules: z.array(PurchaseRouteRule).max(200),
});
export const PurchaseRouteResult = z.object({
  /** The roles that sign off, in order; empty when no rule applies. */
  steps: z.array(PurchaseRole),
});

export const PurchaseAccrualRequest = z.object({
  lines: z.array(z.object({ orderUnit: PurFils, receivedMilli: PurMilli,
    billedMilli: PurMilli })).max(1000),
});
export const PurchaseAccrualResult = z.object({
  /** Received and not yet billed, at order price, in fils. */
  accruedFils: PurFils,
});

export type PurchaseSettings = z.infer<typeof PurchaseSettings>;
export type PurchaseRequisition = z.infer<typeof PurchaseRequisition>;
export type PurchaseRfq = z.infer<typeof PurchaseRfq>;
export type PurchaseOrder = z.infer<typeof PurchaseOrder>;
export type PurchaseGoodsReceipt = z.infer<typeof PurchaseGoodsReceipt>;
export type PurchaseBillMatch = z.infer<typeof PurchaseBillMatch>;
export type PurchaseMatchRequest = z.infer<typeof PurchaseMatchRequest>;
export type PurchaseMatchResult = z.infer<typeof PurchaseMatchResult>;
export type PurchaseQuoteCompareRequest =
  z.infer<typeof PurchaseQuoteCompareRequest>;
export type PurchaseQuoteComparison =
  z.infer<typeof PurchaseQuoteComparison>;
export type PurchaseRouteRequest = z.infer<typeof PurchaseRouteRequest>;
export type PurchaseRouteResult = z.infer<typeof PurchaseRouteResult>;
export type PurchaseAccrualRequest = z.infer<typeof PurchaseAccrualRequest>;
export type PurchaseAccrualResult = z.infer<typeof PurchaseAccrualResult>;
