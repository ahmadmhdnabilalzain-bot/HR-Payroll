import type { Item, Place, Transfer, World } from "./model";
import { OPENING_VALUE } from "./seed";
import { avgCost } from "./rules";
import { inTransit, valuationByPlace, type PlaceRow } from "./world";

/**
 * Where the figures of the stock reports meet the books. Every number
 * here is a SUM OF STORED VALUES (the value each movement and each
 * transfer carries, worked out once when it was recorded): nothing is
 * recomputed from an average and a quantity, so a report cannot drift
 * from the ledger the way a recomputed valuation does.
 */

/** One line of the valuation: stock at a place, or stock in transit. */
export type ValueLine =
  | { kind: "place"; item: Item; row: PlaceRow }
  | { kind: "transit"; item: Item; x: Transfer };

/** Transfers still on the road on a day (sent on or before it). */
export const transitAsOf = (w: World, asOf: string): Transfer[] =>
  inTransit(w).filter((x) => x.date <= asOf);

/** Every item and place with stock (or a past), then what is in
 * transit; sorted by item code, then place code. */
export function valueLines(w: World, asOf: string): ValueLine[] {
  const places = valuationByPlace(w, asOf).map((row): ValueLine =>
    ({ kind: "place", item: row.item, row }));
  const transit = transitAsOf(w, asOf).flatMap((x): ValueLine[] => {
    const item = w.items.find((i) => i.id === x.itemId);
    return item === undefined ? [] : [{ kind: "transit", item, x }];
  });
  const key = (l: ValueLine): string => `${l.item.code}\u0000${
    l.kind === "place" ? `0\u0000${l.row.place.code}`
      : `1\u0000${l.x.id}`}`;
  const by = (a: ValueLine, b: ValueLine): number => cmp(key(a), key(b));
  return [...places, ...transit].sort(by);
}

const cmp = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

export const lineQty = (l: ValueLine): number =>
  l.kind === "place" ? l.row.qty : l.x.qty;
export const lineValueOf = (l: ValueLine): number =>
  l.kind === "place" ? l.row.value : l.x.value;
export const lineAvg = (l: ValueLine): number => l.kind === "place"
  ? l.row.avg : avgCost({ qty: l.x.qty, value: l.x.value });

/** A place as the reports name it: its code and its name. */
export const placeLabel = (p: Place, lang: "en" | "ar"): string =>
  `${p.code} ${lang === "ar" && p.nameAr !== "" ? p.nameAr : p.name}`;

export interface Tie {
  /** Stock at places plus stock in transit. */
  total: number;
  places: number;
  transit: number;
  /** Of the total, the seeded opening count: history from before the
   * window, in the books as a demo opening journal (G2). */
  opening: number;
  /** What the books should hold: the whole total (the opening count is
   * in the books too). */
  inBooks: number;
  /** The 1320 balance in the ledger. */
  books: number;
  agrees: boolean;
}

/** The bridge from the stock reports to the 1320 balance. */
export function bookTie(w: World, asOf: string, ledger1320: number): Tie {
  const places = valuationByPlace(w, asOf)
    .reduce((n, r) => n + r.value, 0);
  const transit = transitAsOf(w, asOf).reduce((n, x) => n + x.value, 0);
  const total = places + transit;
  const inBooks = total;
  return { total, places, transit, opening: OPENING_VALUE, inBooks,
    books: ledger1320, agrees: inBooks === ledger1320 };
}

/** Units and value gained and lost across count lines (signed). */
export function varianceSums(lines: readonly { variance: number | null;
  value: number }[]): { gainUnits: number; lostUnits: number;
  gainValue: number; lostValue: number } {
  const t = { gainUnits: 0, lostUnits: 0, gainValue: 0, lostValue: 0 };
  for (const l of lines) {
    if (l.variance !== null && l.variance > 0) t.gainUnits += l.variance;
    if (l.variance !== null && l.variance < 0) t.lostUnits -= l.variance;
    if (l.value > 0) t.gainValue += l.value;
    if (l.value < 0) t.lostValue -= l.value;
  }
  return t;
}
