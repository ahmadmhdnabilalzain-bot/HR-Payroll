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

export interface Item {
  id: string;
  /** Unique, capitals, no spaces inside: "PAP-A4". */
  code: string;
  name: string;
  nameAr: string;
  unit: UnitId;
  /** At or below this many, the item is low. 0: no level set. */
  reorder: number;
  note: string;
  by: string;
  on: string;
}

export type ItemFields = Pick<Item, "code" | "name" | "nameAr" | "unit" |
  "reorder" | "note">;

/** in: stock received. out: stock leaving. adjust: a count or a loss.
 * void: a counter-movement that takes another one back. */
export type MoveKind = "in" | "out" | "adjust" | "void";

export const OUT_REASONS = ["sale", "used", "sample"] as const;
export type OutReason = (typeof OUT_REASONS)[number];

export const ADJUST_REASONS = ["count-up", "count-down", "written-off",
  "damaged"] as const;
export type AdjustReason = (typeof ADJUST_REASONS)[number];

/** Where stock in came from: a supplier, or an opening count. */
export const IN_SOURCES = ["supplier", "opening"] as const;
export type InSource = (typeof IN_SOURCES)[number];

export interface Movement {
  id: string;
  itemId: string;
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

export interface StockState {
  items: Item[];
  edits: Record<string, ItemFields>;
  moves: Movement[];
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { item: number; move: number };
}

export interface StockSlice {
  stock: StockState;
}

export const STOCK_INITIAL: StockState = { items: [], edits: {},
  moves: [], next: { item: 1, move: 1 } };

/** The seeded rows with the ones made in the demo, in order. */
export interface World {
  items: Item[];
  moves: Movement[];
}

/** The accounts stock posts to (the shared chart, ledger/accounts). */
export const INVENTORY = "1320";
export const ACCRUED = "2020";
export const COGS = "5510";
export const WRITTEN_OFF = "5520";
