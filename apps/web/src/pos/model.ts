/**
 * Point of sale in the demo: a price list of its own, shifts with a cash
 * float, sales, returns and discount sign-offs. Plain data and pure
 * functions, so the rules are tested without a screen.
 *
 * Money is whole fils in a safe integer, never a float. Prices exclude
 * VAT; VAT is worked out by the engine (vat.ts). Stock items carry cost,
 * never a selling price, so the till keeps its own price list.
 */
export type Fils = number;

/** The most a single amount may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;
export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

/** Units on one line, and lines on one sale. */
export const MAX_QTY = 9_999;
export const MAX_LINES = 60;
/** The most one sale may hold before VAT: AED 100,000 in fils. */
export const MAX_SALE = 10_000_000;

/** VAT codes of a product (the same four the invoices use). */
export const TAX_CODES = ["SR", "ZR", "EX", "OOS"] as const;
export type TaxCode = (typeof TAX_CODES)[number];

/** The one till of the demo. A copy may add more; numbers are per till. */
export const TILL = "T1";

export const CATEGORIES = [
  { id: "stationery", en: "Stationery", ar: "قرطاسية" },
  { id: "cleaning", en: "Cleaning", ar: "تنظيف" },
  { id: "tech", en: "Office tech", ar: "تقنية المكاتب" },
  { id: "safety", en: "Safety", ar: "السلامة" },
  { id: "pantry", en: "Pantry", ar: "المؤن" },
  { id: "gifts", en: "Gifts", ar: "هدايا" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id);

/** The cash denominations in AED, largest first, as fils. */
export const DENOMS: readonly Fils[] = [100_000, 50_000, 20_000, 10_000,
  5_000, 2_000, 1_000, 500, 100, 50, 25];
/** A cash count: how many of each denomination (key: its fils value). */
export type Counts = Record<string, number>;
export const MAX_COUNT = 100_000;

export interface Product {
  id: string;
  sku: string;
  /** Digits only. */
  barcode: string;
  name: string;
  nameAr: string;
  /** Selling price, excluding VAT. */
  unitPrice: Fils;
  vat: TaxCode;
  /** The stock item it takes from, or "" for none. */
  stockCode: string;
  active: boolean;
  category: CategoryId;
  by: string;
  on: string;
}
export type ProductFields = Pick<Product, "sku" | "barcode" | "name" |
  "nameAr" | "unitPrice" | "vat" | "stockCode" | "active" | "category">;

export const LIMIT_ROLES = ["manager", "hr", "gm"] as const;
export type LimitRole = (typeof LIMIT_ROLES)[number];
export interface Limit { line: number; sale: number }

export interface PosSetup {
  limits: Record<LimitRole, Limit>;
  /** Payment methods the till offers. */
  cash: boolean;
  card: boolean;
  footer: string;
  footerAr: string;
}

export const DEFAULT_SETUP: PosSetup = {
  limits: { manager: { line: 5, sale: 5 }, hr: { line: 10, sale: 10 },
    gm: { line: 100, sale: 100 } },
  cash: true, card: true,
  footer: "Thank you. Keep this receipt for returns.",
  footerAr: "شكراً لكم. احتفظوا بالإيصال للإرجاع.",
};

export type Method = "cash" | "card";

export interface Payment {
  method: Method;
  /** Applied to the sale's total. */
  amount: Fils;
  /** Cash handed over (>= amount), else 0. */
  tendered: Fils;
  change: Fils;
  /** The demo terminal's reference for a card, else "". */
  ref: string;
}

export interface SaleLine {
  id: string;
  productId: string;
  sku: string;
  name: string;
  nameAr: string;
  qty: number;
  unitPrice: Fils;
  vatCode: TaxCode;
  stockCode: string;
  linePct: number;
  /** qty x unit price, before any discount. */
  gross0: Fils;
  lineDisc: Fils;
  /** This line's share of the whole-sale discount. */
  saleDisc: Fils;
  net: Fils;
  vat: Fils;
}

export interface Sale {
  id: string;
  /** "T1-0004": per till, never reused. */
  number: string;
  till: string;
  shiftId: string;
  date: string;
  cashier: string;
  lines: SaleLine[];
  salePct: number;
  discReason: string;
  /** Sign-offs used for a discount above the cashier's limit. */
  signoffs: string[];
  subtotal: Fils;
  lineDisc: Fils;
  saleDisc: Fils;
  net: Fils;
  vat: Fils;
  total: Fils;
  payments: Payment[];
  /** "queued": saved on this till, not yet synced (demo only). */
  sync: "queued" | "synced";
  void: { reason: string; by: string; on: string } | null;
}

export interface ReturnLine { lineId: string; qty: number; net: Fils;
  vat: Fils }
export interface Refund { method: Method; amount: Fils; ref: string }

export interface Return {
  id: string;
  /** "RF-T1-0002". */
  number: string;
  saleId: string;
  shiftId: string;
  date: string;
  by: string;
  lines: ReturnLine[];
  net: Fils;
  vat: Fils;
  total: Fils;
  refunds: Refund[];
  reason: string;
}

export interface Shift {
  id: string;
  /** "SH-T1-0001". */
  number: string;
  till: string;
  cashier: string;
  openedOn: string;
  float: Fils;
  floatCount: Counts;
  status: "open" | "closed";
  closedOn: string;
  closedBy: string;
  counted: Fils;
  countedCount: Counts;
  /** Frozen at close: float + cash sales - cash refunds. */
  expected: Fils;
  /** Counted less expected; negative is short. */
  variance: number;
  reason: string;
}

export interface Signoff {
  id: string;
  kind: "line" | "sale";
  pct: number;
  /** What the discount is for, in words. */
  subject: string;
  requestedBy: string;
  requestedOn: string;
  status: "waiting" | "signed" | "declined";
  by: string;
  on: string;
  note: string;
  /** The sale that used it, once it has. */
  usedBy: string;
}

export interface PosSlice { pos: PosState }

export interface PosState {
  products: Product[];
  edits: Record<string, ProductFields>;
  setup: PosSetup;
  shifts: Shift[];
  sales: Sale[];
  returns: Return[];
  signoffs: Signoff[];
  /** Working offline (demo): sales are saved as queued. */
  offline: boolean;
  /** Product ids; the rest are numbered from the lists (never reused,
   * nothing is deleted), so a replayed step gives the same number. */
  next: { product: number };
}

export const POS_INITIAL: PosState = {
  products: [], edits: {}, setup: DEFAULT_SETUP, shifts: [], sales: [],
  returns: [], signoffs: [], offline: false,
  next: { product: 1 },
};

/** "0004" from 4. */
export const padNo = (n: number): string => String(n).padStart(4, "0");
