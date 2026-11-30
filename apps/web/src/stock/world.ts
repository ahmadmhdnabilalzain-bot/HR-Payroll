import { EMPTY, apply, avgCost } from "./rules";
import type {
  Item,
  Movement,
  Position,
  StockState,
  World,
} from "./model";
import { SEED_ITEMS, SEED_MOVES } from "./seed";

/**
 * The seeded rows and the ones made in the demo, as one world. Edits
 * to an item sit beside it, so the seeded record is never rewritten.
 */
export function world(s: StockState): World {
  const items = [...SEED_ITEMS, ...s.items].map((i): Item =>
    s.edits[i.id] === undefined ? i : { ...i, ...s.edits[i.id]! });
  return { items, moves: [...SEED_MOVES, ...s.moves] };
}

export const itemOf = (w: World, id: string): Item | undefined =>
  w.items.find((i) => i.id === id);

export const moveOf = (w: World, id: string): Movement | undefined =>
  w.moves.find((m) => m.id === id);

export const isSeed = (id: string): boolean =>
  SEED_MOVES.some((m) => m.id === id);

/** What is on hand for one item, from movements dated up to `asOf`. */
export function positionOf(w: World, itemId: string,
  asOf: string = "9999-12-31"): Position {
  return w.moves.filter((m) => m.itemId === itemId && m.date <= asOf)
    .reduce(apply, EMPTY);
}

/** The movement that takes another back, if any. */
export const voidOf = (w: World, id: string): Movement | undefined =>
  w.moves.find((m) => m.voids === id);

/** The latest date any movement of the item carries ("" if none). */
export const latestDate = (w: World, itemId: string): string =>
  w.moves.filter((m) => m.itemId === itemId)
    .reduce((d, m) => m.date > d ? m.date : d, "");

export interface ValueRow {
  item: Item;
  qty: number;
  avg: number;
  value: number;
}

/** Every item as at a date: units, average cost, value. */
export const valuation = (w: World, asOf: string): ValueRow[] =>
  w.items.map((item) => {
    const p = positionOf(w, item.id, asOf);
    return { item, qty: p.qty, avg: avgCost(p), value: p.value };
  });

export const totalValue = (rows: readonly ValueRow[]): number =>
  rows.reduce((n, r) => n + r.value, 0);

/** Items at or below their reorder level (a level of 0 is not set). */
export const lowRows = (w: World, asOf: string): ValueRow[] =>
  valuation(w, asOf).filter((r) => r.item.reorder > 0 &&
    r.qty <= r.item.reorder);

/** How many to order to reach twice the level (the rule, stated on
 * the page): 2 x level less what is on hand, never below 1. */
export const reorderQty = (r: ValueRow): number =>
  Math.max(1, 2 * r.item.reorder - r.qty);
