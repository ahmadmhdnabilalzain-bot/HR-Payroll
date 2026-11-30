import { SEED_STATE } from "./seedState";
/**
 * Stock in the demo: items, and the movements that change what is on
 * hand. Plain data and pure functions, so the rules are tested without
 * a screen.
 *
 * Quantities are whole numbers (a unit is a unit: one box, one metre).
 * Money is whole fils in a safe integer, never a float. A movement keeps
 * the value it moved, worked out once when it was recorded (rules.ts),
 * so the books, the valuation and the item page all read the same
 * figure and never re-price history.
 */
export type Fils = number;

/** The most a single value may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;
/** The most one movement may carry, in units. */
export const MAX_QTY = 1_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

export const isQty = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 1 && n <= MAX_QTY;

/** The units of measure an item may use, with their Arabic names. */
export const UNITS = [
  { id: "each", en: "Each", ar: "قطعة" },
  { id: "box", en: "Box", ar: "صندوق" },
  { id: "carton", en: "Carton", ar: "كرتون" },
  { id: "pack", en: "Pack", ar: "عبوة" },
  { id: "set", en: "Set", ar: "طقم" },
  { id: "kg", en: "Kilogram", ar: "كيلوغرام" },
  { id: "litre", en: "Litre", ar: "لتر" },
  { id: "metre", en: "Metre", ar: "متر" },
  { id: "hour", en: "Hour", ar: "ساعة" },
] as const;
export type UnitId = (typeof UNITS)[number]["id"];
export const UNIT_IDS: readonly string[] = UNITS.map((u) => u.id);

/** The four groups the company keeps its stock in. */
export const CATS = [
  { id: "office", en: "Office supplies", ar: "مستلزمات مكتبية" },
  { id: "it", en: "IT and electronics", ar: "تقنية المعلومات والإلكترونيات" },
  { id: "cleaning", en: "Cleaning and facilities",
    ar: "التنظيف والمرافق" },
  { id: "safety", en: "Safety and site", ar: "السلامة والموقع" },
] as const;
export type CatId = (typeof CATS)[number]["id"];
export const CAT_IDS: readonly string[] = CATS.map((c) => c.id);

export interface Item {
  id: string;
  /** Unique, capitals, no spaces inside: "PAP-A4". */
  code: string;
  name: string;
  nameAr: string;
  unit: UnitId;
  /** The group it is kept in (CATS). */
  cat: CatId;
  /** At or below this many, the item is low. 0: no level set. */
  reorder: number;
  /** Order up to this many (free stock plus incoming). 0: none set, the
   * rule is twice the reorder level. */
  max: number;
  note: string;
  by: string;
  on: string;
}

export type ItemFields = Pick<Item, "code" | "name" | "nameAr" | "unit" |
  "cat" | "reorder" | "max" | "note">;

/** in: stock received. out: stock leaving. adjust: a count or a loss.
 * void: a counter-movement that takes another one back. xout and xin:
 * the two halves of a transfer (value stays inside stock, so neither
 * posts); a transfer is the record in `xfers`. */
export type MoveKind = "in" | "out" | "adjust" | "void" | "xout" | "xin";

export const OUT_REASONS = ["sale", "used", "sample"] as const;
export type OutReason = (typeof OUT_REASONS)[number];

export const ADJUST_REASONS = ["count-up", "count-down", "written-off",
  "damaged"] as const;
export type AdjustReason = (typeof ADJUST_REASONS)[number];

/** Where stock in came from: a supplier, or an opening count. */
export const IN_SOURCES = ["supplier", "opening", "purchase"] as const;
export type InSource = (typeof IN_SOURCES)[number];

/** A purchase order line a receipt is booked against (a port, ports.ts). */
export interface PoRef { id: string; line: string; no: string }

/** The place stock is held when none is named (seed.ts). */
export const DEFAULT_LOC = "loc-s1";

export interface Movement {
  id: string;
  itemId: string;
  /** The place the stock is held (a warehouse, location or bin). */
  locId: string;
  /** The transfer this is half of, else null. */
  xfer: string | null;
  /** The purchase order line it was received against, else null. */
  po: PoRef | null;
  /** The reservation it used up, else null. */
  res: string | null;
  kind: MoveKind;
  /** The day it counts for (never in a closed month). */
  date: string;
  /** Units moved, always positive; `dir` says which way. */
  qty: number;
  dir: 1 | -1;
  /** The value moved, in fils (cost, never a selling price). */
  value: Fils;
  /** Cost per unit for stock in and a count up; null otherwise. */
  unitCost: Fils | null;
  /** The source for stock in, the reason for out and adjust; "" for a
   * void (the reason is in `note`). */
  reason: string;
  /** Supplier or opening reference, or the text of an out. */
  ref: string;
  /** Why, for an adjustment or a void. */
  note: string;
  /** The movement this one takes back. */
  voids: string | null;
  by: string;
  on: string;
}

/** What is on hand for one item: units and their value in fils. */
export interface Position {
  qty: number;
  value: Fils;
}

export type PlaceKind = "warehouse" | "location" | "bin";
export const PLACE_KINDS: readonly PlaceKind[] = ["warehouse", "location",
  "bin"];

/** A warehouse, a location inside it, or a bin. Stock sits at any. */
export interface Place {
  id: string;
  /** Unique, capitals: "WH-MAIN", "A-01". */
  code: string;
  name: string;
  nameAr: string;
  kind: PlaceKind;
  /** Warehouse: null. Location: a warehouse. Bin: a location or a
   * warehouse. */
  parent: string | null;
  by: string;
  on: string;
}
export type PlaceFields = Pick<Place, "code" | "name" | "nameAr" | "kind" |
  "parent">;

/** in-transit: left the source, not yet received. received: booked at
 * the destination (maybe short). cancelled: put back at the source. */
export type XferStatus = "in-transit" | "received" | "cancelled";

/** Stock moving between two places. `value` is the cost it left with,
 * worked out once at dispatch; the destination takes `recvValue`, and a
 * shortage `shortValue` is written off (the only part that posts). */
export interface Transfer {
  id: string;
  itemId: string;
  qty: number;
  from: string;
  to: string;
  date: string;
  value: Fils;
  status: XferStatus;
  recvQty: number;
  recvValue: Fils;
  shortValue: Fils;
  /** Day received or cancelled; "" while in transit. */
  closed: string;
  note: string;
  by: string;
  on: string;
}

/** held: reduces free stock until `until` (inclusive; "" never expires).
 * used: a stock out consumed it. released: cancelled by a person. An
 * expired hold is derived (held and `until` before today), never stored. */
export type ResStatus = "held" | "used" | "released";
export interface Reservation {
  id: string;
  itemId: string;
  locId: string;
  qty: number;
  /** What it is held for: an order, a job, a customer. */
  ref: string;
  date: string;
  until: string;
  status: ResStatus;
  closed: string;
  by: string;
  on: string;
}

export interface CountLine {
  itemId: string;
  /** Units at the place when the count was frozen. */
  snap: number;
  /** Their value in fils when frozen. */
  snapValue: Fils;
  /** Units found by the person counting; null: not counted yet. */
  counted: number | null;
}

/** A count freezes what the system says at `mark` (the movement counter
 * then); movements recorded after it are applied on top, so the adjust
 * is counted less frozen: no false losses (reconcile in counts.ts). */
export interface Count {
  id: string;
  locId: string;
  date: string;
  mark: number;
  lines: CountLine[];
  status: "open" | "closed" | "cancelled";
  /** Day closed or cancelled; "" while open. */
  closed: string;
  /** The movements the close made, by item id. */
  made: Record<string, string>;
  note: string;
  by: string;
  on: string;
}

/** A request to buy more, kept by stock; `via` says where it went. */
export interface ReorderRequest {
  id: string;
  date: string;
  lines: { itemId: string; qty: number }[];
  via: "stock" | "purchase";
  status: "open" | "closed";
  by: string;
  on: string;
}

export interface StockState {
  items: Item[];
  edits: Record<string, ItemFields>;
  moves: Movement[];
  places: Place[];
  xfers: Transfer[];
  res: Reservation[];
  counts: Count[];
  reqs: ReorderRequest[];
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { item: number; move: number; place: number; xfer: number;
    res: number; count: number; req: number };
}

export interface StockSlice {
  stock: StockState;
}

export const STOCK_INITIAL: StockState = SEED_STATE;

/** A state with none of the demo's own rows (tests start from it). */
export const STOCK_BLANK: StockState = { items: [], edits: {}, moves: [],
  places: [], xfers: [], res: [], counts: [], reqs: [],
  next: { item: 1, move: 1, place: 1, xfer: 1, res: 1, count: 1, req: 1 } };

/** The seeded rows with the ones made in the demo, in order. */
export interface World {
  items: Item[];
  moves: Movement[];
  places: Place[];
  xfers: Transfer[];
  res: Reservation[];
  counts: Count[];
  reqs: ReorderRequest[];
}

/** The accounts stock posts to (the shared chart, ledger/accounts). */
export const INVENTORY = "1320";
export const ACCRUED = "2020";
export const COGS = "5510";
export const WRITTEN_OFF = "5520";
