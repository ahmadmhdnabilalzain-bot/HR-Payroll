import { describe, expect, it } from "vitest";
import { STOCK_INITIAL, CATS, DEFAULT_LOC } from "../../src/stock/model";
import { SEED_ITEMS, SEED_MOVES, SEED_PLACES, SEED_TRANSIT, OPENING_VALUE }
  from "../../src/stock/seed";
import { stockPostings } from "../../src/stock/postings";
import { INITIAL } from "../../src/demo/state";
import { lowRows, inTransit, positionOf, totalValue, transitValue,
  valuation, valuationByPlace, world, reservedQty }
  from "../../src/stock/world";
import { openCountFor } from "../../src/stock/counts";
import { freeStock } from "../../src/wiring/stock-sales-read";

const DAY = "2026-10-27";
const w = world(STOCK_INITIAL);

describe("the demo's stock room is full, and posts nothing", () => {
  it("has 25 to 40 items in the four groups, every group used", () => {
    expect(SEED_ITEMS.length).toBeGreaterThanOrEqual(25);
    expect(SEED_ITEMS.length).toBeLessThanOrEqual(40);
    for (const c of CATS) {
      expect(SEED_ITEMS.some((i) => i.cat === c.id), c.id).toBe(true);
    }
    expect(new Set(SEED_ITEMS.map((i) => i.code)).size)
      .toBe(SEED_ITEMS.length);
  });

  it("has three warehouses with bins, and stock at several places", () => {
    expect(SEED_PLACES.filter((p) => p.kind === "warehouse")).toHaveLength(3);
    expect(SEED_PLACES.filter((p) => p.kind === "bin").length)
      .toBeGreaterThanOrEqual(3);
    const held = new Set(valuationByPlace(w, DAY).filter((r) => r.qty > 0)
      .map((r) => r.place.id));
    expect(held.size).toBeGreaterThanOrEqual(5);
    expect(SEED_PLACES[0]!.id).toBe(DEFAULT_LOC);
  });

  it("is worth AED 12,120.00 in all, in transit included", () => {
    const places = totalValue(valuation(w, DAY));
    expect(places + transitValue(w)).toBe(1_212_000);
    expect(OPENING_VALUE).toBe(1_212_000);
    expect(SEED_TRANSIT).toBe(transitValue(w));
    const byPlace = valuationByPlace(w, DAY).reduce((n, r) => n + r.value, 0);
    expect(byPlace).toBe(places);
    const stored = SEED_MOVES.reduce((n, m) => n + m.dir * m.value, 0);
    expect(stored).toBe(places);
  });

  it("has one transfer in transit and one finished, both quiet", () => {
    expect(inTransit(w)).toHaveLength(1);
    expect(w.xfers.filter((x) => x.status === "received")).toHaveLength(1);
    for (const x of w.xfers) {
      const out = w.moves.find((m) => m.xfer === x.id && m.kind === "xout")!;
      expect(out.value, x.id).toBe(x.value);
      expect(out.qty, x.id).toBe(x.qty);
      expect(out.locId, x.id).toBe(x.from);
    }
    expect(stockPostings(INITIAL, "company" as never)).toEqual([]);
  });

  it("has exactly three low items, one of them low only through a hold", () => {
    const low = lowRows(w, DAY).map((r) => r.item.code).sort();
    expect(low).toEqual(["HND-SP", "NTB-A5", "TON-K1"]);
    const notebooks = w.items.find((i) => i.code === "NTB-A5")!;
    expect(positionOf(w, notebooks.id).qty).toBeGreaterThan(
      notebooks.reorder);
    expect(reservedQty(w, notebooks.id, DAY)).toBe(8);
  });

  it("has a count half done, its snapshot equal to the books", () => {
    const c = STOCK_INITIAL.counts[0]!;
    expect(openCountFor(w, c.locId)?.id).toBe(c.id);
    expect(c.lines.some((l) => l.counted !== null)).toBe(true);
    expect(c.lines.some((l) => l.counted === null)).toBe(true);
    for (const l of c.lines) {
      const p = positionOf(w, l.itemId, "9999-12-31", c.locId);
      expect([l.itemId, p.qty, p.value]).toEqual([l.itemId, l.snap,
        l.snapValue]);
    }
    expect(STOCK_INITIAL.next).toMatchObject({ xfer: 3, res: 2, count: 3 });
  });

  it("keeps history in date order for each item and place", () => {
    const last = new Map<string, string>();
    for (const m of SEED_MOVES) {
      const k = `${m.itemId}|${m.locId}`;
      expect(m.date >= (last.get(k) ?? ""), m.id).toBe(true);
      last.set(k, m.date);
    }
  });

  it("promises a sale only what one place can give, holds taken off", () => {
    // PAP-A4: 16 at the depot and 6 at A-01; NTB-A5: 20 on the shelf, 8 held.
    expect(freeStock(INITIAL, "item-s1")).toBe(16);
    expect(freeStock(INITIAL, "item-s8")).toBe(12);
  });
});
