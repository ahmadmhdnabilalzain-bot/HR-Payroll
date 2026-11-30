/**
 * Purchase arithmetic (commercial modules contract, task 17). Pure: no
 * clock, no store. Money is whole fils in a safe integer, quantities
 * are whole thousandths of a unit ("milli": 2.5 units = 2500), rates
 * are basis points (100 = 1 per cent). Rounding is half up, on the
 * line, so a sum of lines is always the sum of its rounded lines.
 */
export type PurchaseRole = "department-head" | "finance-officer" | "gm";

/** An order or requisition line as the maths sees it. */
export interface LineIn {
  id: string;
  qtyMilli: number;
  unitFils: number;
  /** VAT rate in basis points; 0 for zero-rated, exempt, out of scope. */
  vatBp: number;
}

export interface Amounts {
  net: number;
  vat: number;
  gross: number;
}

/** One rung of a sign-off route: up to an amount, who must sign. */
export interface RouteTier {
  /** The most this rung covers, in fils; null: no limit. */
  upToFils: number | null;
  /** Roles that sign off, in order. */
  steps: readonly PurchaseRole[];
}

/** The route for a cost centre ("*": every other centre). */
export interface RouteRule {
  costCentre: string;
  tiers: readonly RouteTier[];
}

export interface RfqLineIn {
  id: string;
  qtyMilli: number;
}

/** One supplier's answer to a request for quotation. */
export interface QuoteIn {
  supplierId: string;
  leadDays: number;
  /** ISO date; the quote is not valid after it. */
  validUntil: string;
  /** Unit price per RFQ line id; null or missing: not quoted. */
  prices: Readonly<Record<string, number | null | undefined>>;
}

export interface QuoteLineOut {
  lineId: string;
  unitFils: number | null;
  net: number | null;
  /** The lowest price among valid quotes for this line. */
  best: boolean;
}

export interface QuoteOut {
  supplierId: string;
  lines: QuoteLineOut[];
  /** Every line is priced. */
  complete: boolean;
  expired: boolean;
  netTotal: number;
  leadDays: number;
  /** 1 = cheapest complete, valid quote; null: not ranked. */
  rank: number | null;
  /** How much less than the dearest ranked quote, in fils. */
  savingFils: number;
}

export interface QuoteComparison {
  quotes: QuoteOut[];
  /** The supplier of rank 1, or null when no quote can be ranked. */
  recommendedId: string | null;
  /** Per line: the supplier with the lowest valid price, or null. */
  bestByLine: Record<string, string | null>;
}

/** Percent tolerances, in basis points, and an absolute one in fils. */
export interface Tolerances {
  /** Billed quantity above what is received and not yet billed. */
  qtyBp: number;
  /** Billed unit price above or below the order's. */
  priceBp: number;
  /** A line's net difference at or under this passes whatever the %. */
  absFils: number;
}

export interface MatchLineIn {
  orderLineId: string;
  orderUnit: number;
  /** Received so far, all receipts. */
  receivedMilli: number;
  /** Billed on earlier bills of this order. */
  billedBeforeMilli: number;
  /** This bill. */
  billedMilli: number;
  billedUnit: number;
}

export type MatchFlag = "not-received" | "over-billed" | "price-up" |
  "price-down";
export type MatchStatus = "matched" | "within-tolerance" | "mismatch";

export interface MatchLineOut {
  orderLineId: string;
  status: MatchStatus;
  flags: MatchFlag[];
  /** Billed minus what may be billed (received less billed before). */
  qtyVarianceMilli: number;
  /** Billed unit minus order unit, in fils. */
  priceVarianceFils: number;
  /** Net as billed minus net at order price for the billed quantity. */
  netVarianceFils: number;
  netBilled: number;
  netAtOrder: number;
}

export interface MatchOut {
  /** The worst of the lines; "matched" for no lines. */
  status: MatchStatus;
  lines: MatchLineOut[];
  netBilled: number;
  netAtOrder: number;
  netVarianceFils: number;
}

export interface GrniLineIn {
  orderUnit: number;
  receivedMilli: number;
  /** Quantity cleared by bills handed to payables. */
  billedMilli: number;
}

export interface DeliveryIn {
  /** Promised delivery date of the order. */
  promised: string;
  /** Date goods arrived; null: nothing arrived yet. */
  received: string | null;
  /** The date the picture is drawn for (an open, overdue order). */
  asOf: string;
}

export interface PriceIn {
  orderUnit: number;
  billedUnit: number;
  billedMilli: number;
}

export interface Performance {
  deliveries: number;
  onTime: number;
  late: number;
  /** On time over deliveries, in basis points; null: no deliveries. */
  onTimeBp: number | null;
  /** Average days late over the late ones; 0 when none. */
  avgLateDays: number;
  /** Net billed above (+) or below (-) order price, basis points of the
   * net at order price; null: nothing billed. */
  priceVarianceBp: number | null;
  priceVarianceFils: number;
}
