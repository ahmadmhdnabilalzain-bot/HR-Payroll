import { EMPTY, apply, avgCost } from "./rules";
import type {
  Item,
  Movement,
  Place,
  Position,
  Reservation,
  StockState,
  Transfer,
  World,
} from "./model";
import { SEED_ITEMS, SEED_MOVES, SEED_PLACES } from "./seed";

/**
 * The seeded rows and the ones made in the demo, as one world. Edits
 * to an item sit beside it, so the seeded record is never rewritten.
 */
export function world(s: StockState): World {
  const items = [...SEED_ITEMS, ...s.items].map((i): Item =>
    s.edits[i.id] === undefined ? i : { ...i, ...s.edits[i.id]! });
  return { items, moves: [...SEED_MOVES, ...s.moves],
    places: [...SEED_PLACES, ...s.places], xfers: s.xfers, res: s.res,
    counts: s.counts, reqs: s.reqs };
}

export const itemOf = (w: World, id: string): Item | undefined =>
  w.items.find((i) => i.id === id);

export const moveOf = (w: World, id: string): Movement | undefined =>
  w.moves.find((m) => m.id === id);

export const placeOf = (w: World, id: string): Place | undefined =>
  w.places.find((p) => p.id === id);

export const xferOf = (w: World, id: string): Transfer | undefined =>
  w.xfers.find((x) => x.id === id);

export const isSeed = (id: string): boolean =>
  SEED_MOVES.some((m) => m.id === id);

/** The movement's number (`mov-12` is 12); seeded rows are 0, so they
 * are always before any count's mark. */
export const seqOf = (id: string): number => {
  const n = /^mov-(\d+)$/.exec(id);
  return n === null ? 0 : Number(n[1]);
};

/** What is on hand for one item from movements dated up to `asOf`: at
 * one place when `locId` is given, else everywhere (never in transit). */
export function positionOf(w: World, itemId: string,
  asOf: string = "9999-12-31", locId?: string): Position {
  return w.moves.filter((m) => m.itemId === itemId && m.date <= asOf &&
    (locId === undefined || m.locId === locId)).reduce(apply, EMPTY);
}

/** The movement that takes another back, if any. */
export const voidOf = (w: World, id: string): Movement | undefined =>
  w.moves.find((m) => m.voids === id);

/** The latest date any movement of the item carries ("" if none). */
export const latestDate = (w: World, itemId: string): string =>
  w.moves.filter((m) => m.itemId === itemId)
    .reduce((d, m) => m.date > d ? m.date : d, "");

/** A hold counts while held and not past its last day. */
export const isLive = (r: Reservation, asOf: string): boolean =>
  r.status === "held" && (r.until === "" || r.until >= asOf);

/** Units held for an item (at one place, or everywhere) on a day. */
export const reservedQty = (w: World, itemId: string, asOf: string,
  locId?: string): number => w.res.filter((r) => r.itemId === itemId &&
  (locId === undefined || r.locId === locId) && isLive(r, asOf))
  .reduce((n, r) => n + r.qty, 0);

/** Free stock: on hand less what is held. Never below 0 in the report
 * (a hold can outlive a void only if the rules failed; they refuse it). */
export const freeQty = (w: World, itemId: string, asOf: string,
  locId?: string): number => Math.max(0, positionOf(w, itemId, asOf, locId)
  .qty - reservedQty(w, itemId, asOf, locId));

/** Stock that has left a place and is not yet received, by item. */
export const inTransit = (w: World, itemId?: string): Transfer[] =>
  w.xfers.filter((x) => x.status === "in-transit" &&
    (itemId === undefined || x.itemId === itemId));

export const transitValue = (w: World): number => inTransit(w)
  .reduce((n, x) => n + x.value, 0);

export interface ValueRow {
  item: Item;
  qty: number;
  avg: number;
  value: number;
}

/** Every item as at a date: units, average cost, value, all places. */
export const valuation = (w: World, asOf: string): ValueRow[] =>
  w.items.map((item) => {
    const p = positionOf(w, item.id, asOf);
    return { item, qty: p.qty, avg: avgCost(p), value: p.value };
  });

export const totalValue = (rows: readonly ValueRow[]): number =>
  rows.reduce((n, r) => n + r.value, 0);

export interface PlaceRow extends ValueRow {
  place: Place;
  reserved: number;
}

/** Every item at every place where it has, or ever had, stock. The
 * average is per item and place; the value is the sum of the stored
 * movement values, never a recomputation. */
export function valuationByPlace(w: World, asOf: string): PlaceRow[] {
  const rows: PlaceRow[] = [];
  for (const item of w.items) {
    for (const place of w.places) {
      if (!w.moves.some((m) => m.itemId === item.id &&
        m.locId === place.id)) continue;
      const p = positionOf(w, item.id, asOf, place.id);
      rows.push({ item, place, qty: p.qty, avg: avgCost(p),
        value: p.value, reserved: reservedQty(w, item.id, asOf,
          place.id) });
    }
  }
  return rows;
}

/** Units coming in, by item code, from the purchase port (ports.ts);
 * an empty map when purchase is absent. */
export type Incoming = ReadonlyMap<string, number>;

/** Items whose FREE stock plus incoming is at or below the level (a
 * level of 0 is not set). Free stock is on hand less live holds. */
export const lowRows = (w: World, asOf: string,
  incoming: Incoming = new Map()): ValueRow[] =>
  valuation(w, asOf).filter((r) => r.item.reorder > 0 &&
    freeQty(w, r.item.id, asOf) + (incoming.get(r.item.code) ?? 0) <=
      r.item.reorder);

/** How many to order: up to the item's max (or twice the level when
 * none is set) from free stock plus incoming; never below 1. */
export const reorderQty = (r: ValueRow, free: number = r.qty,
  incoming: number = 0): number => Math.max(1,
  (r.item.max > 0 ? r.item.max : 2 * r.item.reorder) - free - incoming);

/** The place with the most free units of an item that can fill `qty` in
 * one go on a day (ties: the first place); null when no one place can.
 * A sale issued from stock takes its units from this place. */
export function bestPlace(w: World, itemId: string, qty: number,
  asOf: string): string | null {
  let best: string | null = null;
  let most = 0;
  for (const p of w.places) {
    const free = freeQty(w, itemId, asOf, p.id);
    if (free >= qty && free > most) { best = p.id; most = free; }
  }
  return best;
}
