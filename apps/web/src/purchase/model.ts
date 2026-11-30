import type {
  PurchaseRole,
  RouteRule,
  Tolerances,
} from "@payroll/engine";
import type { TaxCode } from "../payables/model";
import {
  SEED_INVOICES,
  SEED_NEXT,
  SEED_ORDERS,
  SEED_RECEIPTS,
  SEED_REQS,
} from "./seed";
import { SEED_RFQS } from "./seed-rfq";

/**
 * Purchase in the demo (task 17): requisitions, requests for quotation,
 * purchase orders, goods receipts and the supplier bills matched
 * against them. Plain data. Money is whole fils in a safe integer,
 * quantities are whole thousandths of a unit ("milli"), dates are ISO
 * text. The supplier master, the bill and the payment are Payables';
 * a matched bill is handed to Payables, never copied (ports.ts).
 *
 * Everything shown (what is received, billed, open, accrued) is derived
 * from these rows (derive.ts), so taking a step back needs no second
 * edit and a rebuild never doubles a journal.
 */
export type Fils = number;
export type Milli = number;
export type { PurchaseRole, RouteRule, Tolerances };

/** The tax codes an order line may carry (a decided one). */
export const PO_TAX_CODES = ["SR", "ZR", "EX", "OOS"] as const;
export type PoTaxCode = Extract<TaxCode, (typeof PO_TAX_CODES)[number]>;

/** One sign-off step taken (or declined) on a requisition or order. */
export interface Signature {
  role: PurchaseRole;
  by: string;
  on: string;
  verdict: "sign-off" | "decline";
  reason: string;
}

/** A line as typed on a requisition or an RFQ. */
export interface WantLine {
  id: string;
  description: string;
  qtyMilli: Milli;
  /** The estimate per unit, in fils; 0 when none. */
  estUnitFils: Fils;
  /** A payables expense account code ("6670"), the line's home. */
  account: string;
  /** A stock item id when `stock` is on and the line is an item. */
  itemId: string | null;
}

/** draft, waiting for sign-off, signed off, declined. */
export type ReqState = "draft" | "waiting" | "signed-off" | "declined";

export interface Requisition {
  id: string;
  /** "REQ-0001". */
  number: string;
  title: string;
  /** A cost centre id of the company (people/centres). */
  costCentre: string;
  neededBy: string;
  lines: WantLine[];
  state: ReqState;
  /** The roles that must sign, in order, fixed when it is sent. */
  route: PurchaseRole[];
  signs: Signature[];
  note: string;
  by: string;
  on: string;
  submittedBy: string | null;
}

export interface Quote {
  supplierId: string;
  leadDays: number;
  validUntil: string;
  /** Unit price in fils per RFQ line id; null: not quoted. */
  prices: Record<string, Fils | null>;
  note: string;
  by: string;
  on: string;
}

export type RfqState = "open" | "awarded" | "cancelled";

export interface Rfq {
  id: string;
  /** "RFQ-0001". */
  number: string;
  reqId: string | null;
  title: string;
  costCentre: string;
  lines: WantLine[];
  supplierIds: string[];
  quotes: Quote[];
  state: RfqState;
  awardedTo: string | null;
  awardReason: string;
  by: string;
  on: string;
  decidedBy: string | null;
  decidedOn: string | null;
}

export interface OrderLine {
  id: string;
  description: string;
  qtyMilli: Milli;
  unitFils: Fils;
  taxCode: PoTaxCode;
  account: string;
  itemId: string | null;
}

export interface OrderTerms {
  /** Days from the bill to payment. */
  payDays: number;
  /** The date the supplier promised delivery. */
  deliveryDate: string;
  deliverTo: string;
  notes: string;
}

/** draft, waiting for sign-off, signed off, sent, closed, cancelled. */
export type OrderState = "draft" | "waiting" | "signed-off" | "sent" |
  "closed" | "cancelled";

/** An earlier version of an order, kept when it is revised. */
export interface OrderVersion {
  version: number;
  lines: OrderLine[];
  terms: OrderTerms;
  reason: string;
  /** Who revised it, and when (the revision that replaced this one). */
  by: string;
  on: string;
}

export interface Order {
  id: string;
  /** "PO-0001". */
  number: string;
  version: number;
  supplierId: string;
  reqId: string | null;
  rfqId: string | null;
  costCentre: string;
  lines: OrderLine[];
  terms: OrderTerms;
  state: OrderState;
  route: PurchaseRole[];
  signs: Signature[];
  versions: OrderVersion[];
  by: string;
  on: string;
  submittedBy: string | null;
  sentOn: string | null;
  closedOn: string | null;
  closeReason: string;
  /** Who closed it by hand (only they may reopen); null otherwise. */
  closedBy?: string | null;
}

export interface ReceiptLine {
  orderLineId: string;
  qtyMilli: Milli;
}

/** Goods received against an order (partial receipts are many). */
export interface Receipt {
  id: string;
  /** "GRN-0001". */
  number: string;
  orderId: string;
  date: string;
  lines: ReceiptLine[];
  /** The supplier's delivery note, as typed. */
  deliveryNote: string;
  note: string;
  by: string;
  on: string;
}

export interface InvoiceLine {
  orderLineId: string;
  qtyMilli: Milli;
  unitFils: Fils;
}

/**
 * A supplier's bill as it is matched here, before it is Payables' bill.
 * "entered": waiting to be matched or handed off. "handed-off": Payables
 * holds the bill (`billId`); from then on Payables' states rule it.
 */
export interface Invoice {
  id: string;
  /** "PI-0001". */
  number: string;
  orderId: string;
  /** The number printed on the supplier's bill. */
  supplierRef: string;
  issueDate: string;
  dueDate: string;
  lines: InvoiceLine[];
  state: "entered" | "handed-off";
  /** Why a bill that did not match was handed over anyway. */
  exceptionReason: string;
  billId: string | null;
  by: string;
  on: string;
  handedBy: string | null;
  handedOn: string | null;
}

export interface PurchaseSettings {
  tolerances: Tolerances;
  /** Receiving more than this over the ordered quantity is refused. */
  overReceiptBp: number;
  routes: RouteRule[];
}

export interface PurchaseState {
  requisitions: Requisition[];
  rfqs: Rfq[];
  orders: Order[];
  receipts: Receipt[];
  invoices: Invoice[];
  settings: PurchaseSettings;
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { req: number; rfq: number; order: number; receipt: number;
    invoice: number; line: number };
}

export interface PurchaseSlice {
  purchase: PurchaseState;
}

/**
 * Sign-off routes by amount (fils): the starting rules use the seats
 * every company has (department head, General manager). A company with
 * a finance seat adds the "finance-officer" step in Purchase settings.
 */
export const DEFAULT_ROUTES: RouteRule[] = [{ costCentre: "*", tiers: [
  { upToFils: 500_000, steps: ["department-head"] },
  { upToFils: null, steps: ["department-head", "gm"] }] }];

export const DEFAULT_SETTINGS: PurchaseSettings = {
  tolerances: { qtyBp: 200, priceBp: 100, absFils: 500 },
  overReceiptBp: 1000,
  routes: DEFAULT_ROUTES,
};

/** An empty slice: no rows, every counter at 1 (tests start here). */
export const PURCHASE_EMPTY: PurchaseState = {
  requisitions: [], rfqs: [], orders: [], receipts: [], invoices: [],
  settings: DEFAULT_SETTINGS,
  next: { req: 1, rfq: 1, order: 1, receipt: 1, invoice: 1, line: 1 },
};

/**
 * The demo's start: the fictional seed (seed.ts), plain data, with the
 * counters after it. The seed posts nothing to the ledger and waits on
 * no one but the signers of its two waiting rows (work.ts).
 */
export const PURCHASE_INITIAL: PurchaseState = {
  ...PURCHASE_EMPTY,
  requisitions: [...SEED_REQS], rfqs: [...SEED_RFQS],
  orders: [...SEED_ORDERS],
  receipts: [...SEED_RECEIPTS], invoices: [...SEED_INVOICES],
  next: { ...SEED_NEXT },
};
