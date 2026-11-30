import type {
  Amounts, DeliveryIn, GrniLineIn, LineIn, MatchLineIn, MatchOut,
  Performance, PriceIn, QuoteComparison, QuoteIn, RfqLineIn, RouteRule,
  PurchaseRole, Tolerances,
} from "./types";

const TODO = (n: string): never => { throw new Error(`${n}: not built`); };

/** Net, VAT and gross of a line (half up on net and on VAT). */
export const lineAmounts = (_l: LineIn): Amounts => TODO("lineAmounts");
/** Sum of the lines' amounts. */
export const orderTotals = (_ls: readonly LineIn[]): Amounts =>
  TODO("orderTotals");
/** Net value of a quantity at a unit price, half up. */
export const purchaseNet = (_qtyMilli: number, _unitFils: number): number =>
  TODO("purchaseNet");
/** The roles that must sign off a purchase of this size for this cost
 * centre: the rule of that centre, else the "*" rule; the first rung
 * whose limit covers the amount. [] when no rule applies. */
export const signOffRoute = (_amountFils: number, _costCentre: string,
  _rules: readonly RouteRule[]): PurchaseRole[] => TODO("signOffRoute");
/** Compare quotes line by line (see QuoteComparison). */
export const compareQuotes = (_lines: readonly RfqLineIn[],
  _quotes: readonly QuoteIn[], _asOf: string): QuoteComparison =>
  TODO("compareQuotes");
/** Three-way match of order, receipts and a supplier bill, with
 * tolerances. At zero tolerance it agrees with ledger/match.ts. */
export const matchWithTolerance = (_ls: readonly MatchLineIn[],
  _t: Tolerances): MatchOut => TODO("matchWithTolerance");
/** Value received and not yet billed, at order price (half up per
 * line, on the quantity left to bill). */
export const accruedNotBilled = (_ls: readonly GrniLineIn[]): number =>
  TODO("accruedNotBilled");
/** On-time delivery and price variance of one supplier. */
export const supplierPerformance = (_d: readonly DeliveryIn[],
  _p: readonly PriceIn[]): Performance => TODO("supplierPerformance");
