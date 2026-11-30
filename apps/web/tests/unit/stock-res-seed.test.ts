// @vitest-environment node
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { SEED_RES } from "../../src/stock/seed-res";
import { reduceStock } from "../../src/stock/state";
import { SEED_ITEMS } from "../../src/stock/seed";
import {
  freeQty, isLive, lowRows, positionOf, reservedQty, world,
} from "../../src/stock/world";

const TODAY = "2026-10-27";
const w = world(INITIAL.stock);

describe("the stock hold seed", () => {
  it("is the demo's start state, plain data, counter after it", () => {
    expect(INITIAL.stock.res).toEqual([...SEED_RES]);
    expect(JSON.parse(JSON.stringify(INITIAL.stock))).toEqual(INITIAL.stock);
    expect(INITIAL.stock.next.res).toBe(SEED_RES.length + 1);
    const ids = SEED_RES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("holds real items at a real place, and shows every status", () => {
    const items = new Set(SEED_ITEMS.map((i) => i.id));
    for (const r of SEED_RES) {
      expect(items.has(r.itemId)).toBe(true);
      expect(w.places.some((p) => p.id === r.locId)).toBe(true);
      expect(r.qty).toBeLessThanOrEqual(positionOf(w, r.itemId).qty);
    }
    const live = SEED_RES.filter((r) => isLive(r, TODAY)).map((r) => r.id);
    expect(live).toEqual(["res-s1", "res-s2"]);
    const expired = SEED_RES.filter((r) => r.status === "held" &&
      !isLive(r, TODAY));
    expect(expired.map((r) => r.id)).toEqual(["res-s3"]);
    expect(SEED_RES.filter((r) => r.status === "released")).toHaveLength(1);
  });

  it("reduces free stock only by the live holds, and no item is low", () => {
    expect(reservedQty(w, "item-s4", TODAY)).toBe(100);
    expect(freeQty(w, "item-s4", TODAY)).toBe(500);
    expect(freeQty(w, "item-s5", TODAY)).toBe(25);
    // Paper, toner and cleaner are untouched (the POS demo sells them).
    expect(freeQty(w, "item-s1", TODAY)).toBe(60);
    expect(freeQty(w, "item-s2", TODAY)).toBe(12);
    expect(freeQty(w, "item-s3", TODAY)).toBe(120);
    expect(lowRows(w, TODAY)).toEqual([]);
  });

  it("a seeded hold can be released, and the next hold is res-5", () => {
    const seat: DemoState = { ...INITIAL, role: "hr" };
    const rel = reduceStock(seat, { type: "stk-res-release", id: "res-s1",
      date: TODAY, by: "emp-028", on: TODAY }).stock;
    expect(rel.res.find((r) => r.id === "res-s1")!.status)
      .toBe("released");
    const add = reduceStock(seat, { type: "stk-res-add",
      itemId: "item-s4", locId: "loc-s1", qty: 5, ref: "Job", until: "",
      date: TODAY, by: "emp-028", on: TODAY }).stock;
    expect(add.res.map((r) => r.id)).toContain("res-5");
  });
});
