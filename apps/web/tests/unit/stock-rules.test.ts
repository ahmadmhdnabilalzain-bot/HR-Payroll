import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { planMove, type MoveAction, type Why } from "../../src/stock/plan";
import {
  STOCK_BLANK,
  type ItemFields,
  type StockState,
} from "../../src/stock/model";
import {
  EMPTY,
  apply,
  avgCost,
  outValue,
  roundHalfUp,
} from "../../src/stock/rules";
import { OPENING_VALUE, SEED_ITEMS, SEED_MOVES, SEED_TRANSIT }
  from "../../src/stock/seed";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { positionOf, valuation, world, lowRows, reorderQty, totalValue,
  transitValue } from "../../src/stock/world";
import type { LedgerEvent } from "../../src/ledger/state";

const A = "emp-028";
const DAY = "2026-10-27";
const seat = (role: Role, s: StockState, log: LedgerEvent[] = []):
  DemoState => ({ ...INITIAL, role, stock: s, ledgerLog: log });
const run = (s: StockState, ...as: StockAction[]): StockState =>
  as.reduce((x, a) => reduceStock(seat("hr", x), a).stock, s);

const fields = (code: string, over: Partial<ItemFields> = {}): ItemFields =>
  ({ code, name: `Item ${code}`, nameAr: "", unit: "each", reorder: 5,
    note: "", ...over, cat: "office", max: over.max ?? 0 });
const add = (code: string, over: Partial<ItemFields> = {}): StockAction =>
  ({ type: "stk-item-add", fields: fields(code, over), by: A, on: DAY });
const inn = (itemId: string, qty: number, unitCost: number, date = DAY):
  MoveAction => ({ type: "stk-in", itemId, qty, unitCost, source:
    "supplier", ref: "Acme", date, by: A, on: DAY });
const out = (itemId: string, qty: number, date = DAY): MoveAction =>
  ({ type: "stk-out", itemId, qty, reason: "sale", ref: "INV-1", date,
    by: A, on: DAY });
const why = (s: StockState, a: MoveAction, log: LedgerEvent[] = []):
  Why | null => {
  const r = planMove(s, log, a);
  return r.ok ? null : r.why;
};

const base = (): StockState => run(STOCK_BLANK, add("NEW-1"));

describe("rounding and average cost", () => {
  it("rounds half up", () => {
    const rows: [bigint, bigint, bigint][] = [[1n, 2n, 1n], [3n, 2n, 2n],
      [5n, 3n, 2n], [4n, 3n, 1n], [0n, 5n, 0n], [10n, 4n, 3n],
      [7n, 7n, 1n]];
    for (const [n, d, want] of rows) expect(roundHalfUp(n, d)).toBe(want);
  });

  it("recalculates the average on each stock in", () => {
    let p = apply(EMPTY, { qty: 10, dir: 1, value: 1_000 });
    expect(avgCost(p)).toBe(100);
    p = apply(p, { qty: 5, dir: 1, value: 1_000 });
    expect(p).toEqual({ qty: 15, value: 2_000 });
    expect(avgCost(p)).toBe(133);
    p = apply(p, { qty: 3, dir: 1, value: 500 });
    expect(avgCost(p)).toBe(139);
  });

  it("stock out leaves at the average; the last unit takes the rest", () => {
    const p = { qty: 3, value: 100 };
    expect(outValue(p, 1)).toBe(33);
    expect(outValue(p, 2)).toBe(67);
    expect(outValue(p, 3)).toBe(100);
    expect(outValue(p, 4)).toBeNull();
    expect(outValue(p, 0)).toBeNull();
  });

  it("value never goes negative, whatever the order of ins and outs", () => {
    const step = fc.record({ out: fc.boolean(), qty: fc.integer({ min: 1,
      max: 50 }), cost: fc.integer({ min: 1, max: 100_000 }) });
    fc.assert(fc.property(fc.array(step, { maxLength: 40 }), (xs) => {
      let p = EMPTY;
      for (const x of xs) {
        if (x.out) {
          const v = outValue(p, x.qty);
          if (v !== null) p = apply(p, { qty: x.qty, dir: -1, value: v });
        } else {
          p = apply(p, { qty: x.qty, dir: 1, value: x.qty * x.cost });
        }
        if (p.qty < 0 || p.value < 0) return false;
        if (p.qty === 0 && p.value !== 0) return false;
      }
      return true;
    }));
  });

  it("in then the same quantity out round-trips to nothing on hand", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 1_000 }),
      fc.integer({ min: 1, max: 1_000_000 }), (q, c) => {
        const inV = q * c;
        const p = apply(EMPTY, { qty: q, dir: 1, value: inV });
        const v = outValue(p, q);
        return v === inV && apply(p, { qty: q, dir: -1, value: v })
          .value === 0;
      }));
  });

  it("the average is within half a fil of value over units", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 5_000 }),
      fc.integer({ min: 0, max: 10 ** 9 }), (q, v) => {
        const a = avgCost({ qty: q, value: v });
        return Math.abs(a * q - v) <= q / 2;
      }));
  });
});

describe("the rules table: what is refused, in words", () => {
  const s = run(base(), inn("item-1", 10, 1_000));
  const ok = (a: MoveAction) => why(s, a);

  it("refuses bad quantities and costs", () => {
    expect(ok(inn("item-1", 0, 5))).toBe("bad-qty");
    expect(ok(inn("item-1", 1.5, 5))).toBe("bad-qty");
    expect(ok(inn("item-1", 1, 0))).toBe("bad-cost");
    expect(ok(inn("item-1", 1_000_001, 5))).toBe("bad-qty");
    expect(ok(inn("nope", 1, 5))).toBe("bad-item");
    expect(ok({ ...inn("item-1", 1, 5), ref: "  " } as MoveAction))
      .toBe("need-ref");
  });

  it("refuses negative stock", () => {
    expect(ok(out("item-1", 11))).toBe("negative");
    expect(ok(out("item-1", 10))).toBeNull();
    expect(ok({ type: "stk-adjust", itemId: "item-1", qty: 11, reason:
      "damaged", note: "Dropped", unitCost: null, date: DAY, by: A,
    on: DAY })).toBe("negative");
  });

  it("an adjustment needs a reason of three characters", () => {
    const adj = (note: string): MoveAction => ({ type: "stk-adjust",
      itemId: "item-1", qty: 1, reason: "written-off", note, unitCost: null,
      date: DAY, by: A, on: DAY });
    expect(ok(adj("ab"))).toBe("need-reason");
    expect(ok(adj("   x "))).toBe("need-reason");
    expect(ok(adj("Water damage"))).toBeNull();
  });

  it("a count up with nothing on hand needs a cost", () => {
    const empty = base();
    const up = (c: number | null): MoveAction => ({ type: "stk-adjust",
      itemId: "item-1", qty: 2, reason: "count-up", note: "Found two",
      unitCost: c, date: DAY, by: A, on: DAY });
    expect(why(empty, up(null))).toBe("no-cost");
    expect(why(empty, up(250))).toBeNull();
    expect(why(s, up(null))).toBeNull();
  });

  it("dates: real, not in the future, in an open month, in order", () => {
    expect(ok(inn("item-1", 1, 5, "2026-13-40"))).toBe("bad-date");
    expect(ok({ ...inn("item-1", 1, 5), date: "2026-10-28" }))
      .toBe("future");
    expect(ok(inn("item-1", 1, 5, "2026-09-15"))).toBe("closed-month");
    expect(why(base(), inn("item-1", 1, 5, "2026-10-01"))).toBeNull();
    const later = run(s, inn("item-1", 1, 5, "2026-10-20"));
    expect(why(later, inn("item-1", 1, 5, "2026-10-10")))
      .toBe("before-latest");
  });

  it("a soft-closed month refuses too (the ledger's own check)", () => {
    const log = [{ kind: "period-ask", seq: 1, by: "emp-001", on: DAY,
      period: "2026-10", to: "soft-closed", reason: "Month end",
      posted: [] }, { kind: "period-decide", seq: 2, of: 1, by: "emp-002",
      on: DAY, verdict: "sign", note: "" }] as unknown as LedgerEvent[];
    const w = why(s, inn("item-1", 1, 5), log);
    expect(["soft-closed-month", "closed-month"]).toContain(w);
  });

  it("a movement of 0 stock on hand cannot go out", () => {
    expect(why(base(), out("item-1", 1))).toBe("negative");
  });

  it("an item: unique code, a unit, a level", () => {
    const r = (f: ItemFields, ex = "") => reduceStock(seat("hr", s),
      { type: "stk-item-edit", id: ex, fields: f, by: A }).stock === s;
    expect(run(s, add("new-1")).items).toHaveLength(1);
    expect(run(s, add("PAP-A4")).items).toHaveLength(1);
    expect(run(s, add("bad code!")).items).toHaveLength(1);
    expect(run(s, add("OK-2", { reorder: -1 })).items).toHaveLength(1);
    expect(run(s, add("OK-3", { unit: "pallet" as never })).items)
      .toHaveLength(1);
    expect(run(s, add("OK-4", { name: "  " })).items).toHaveLength(1);
    expect(run(s, add("ok-5")).items.at(-1)?.code).toBe("OK-5");
    expect(r(fields("X"), "ghost")).toBe(true);
  });

  it("the unit is locked once an item has movements", () => {
    const e = (unit: ItemFields["unit"]): StockAction => ({ type:
      "stk-item-edit", id: "item-1", fields: fields("NEW-1", { unit }),
    by: A });
    expect(run(s, e("kg")).edits["item-1"]).toBeUndefined();
    expect(run(base(), e("kg")).edits["item-1"]?.unit).toBe("kg");
  });
});

describe("a movement is taken back by a counter-movement", () => {
  const s0 = run(base(), inn("item-1", 10, 1_000), out("item-1", 4));
  const voidOf = (id: string, note = "Entered by mistake"): MoveAction =>
    ({ type: "stk-void", id, note, date: DAY, by: A, on: DAY });

  it("an out comes back at the value it left at, and nothing is deleted",
    () => {
      const s1 = run(s0, voidOf("mov-2"));
      expect(s1.moves).toHaveLength(3);
      expect(s1.moves[2]).toMatchObject({ kind: "void", voids: "mov-2",
        qty: 4, dir: 1, value: 4_000 });
      expect(positionOf(world(s1), "item-1")).toEqual({ qty: 10,
        value: 10_000 });
    });

  it("needs a reason, once only, and never a counter or an opening",
    () => {
      expect(why(s0, voidOf("mov-2", "no"))).toBe("need-reason");
      const s1 = run(s0, voidOf("mov-2"));
      expect(why(s1, voidOf("mov-2"))).toBe("already-voided");
      expect(why(s1, voidOf("mov-3"))).toBe("is-void");
      expect(why(s1, voidOf("mov-s1"))).toBe("is-seed");
      expect(why(s1, voidOf("mov-99"))).toBe("not-found");
    });

  it("a stock in cannot be taken back once its stock has gone out", () => {
    const s1 = run(base(), inn("item-1", 5, 100), out("item-1", 4));
    expect(why(s1, voidOf("mov-1"))).toBe("void-short");
    expect(why(run(s1, voidOf("mov-2")), voidOf("mov-1"))).toBeNull();
  });

  it("taking back a stock in removes it at its own value", () => {
    const s1 = run(base(), inn("item-1", 5, 100), inn("item-1", 5, 300),
      voidOf("mov-1"));
    expect(positionOf(world(s1), "item-1")).toEqual({ qty: 5,
      value: 1_500 });
  });

  it("a void is dated like any movement: not into a closed month", () => {
    expect(why(s0, { ...voidOf("mov-2"), date: "2026-09-30" }))
      .toBe("closed-month");
  });
});

describe("the seeds, low stock and valuation", () => {
  it("are history: 31 items in four categories, three low, a fixed " +
    "opening value", () => {
    const w = world(INITIAL.stock);
    expect(w.items).toHaveLength(31);
    expect(SEED_ITEMS).toHaveLength(31);
    expect(new Set(SEED_ITEMS.map((i) => i.cat)).size).toBe(4);
    expect(lowRows(w, DAY)).toHaveLength(3);
    // The opening value counts the stock in transit, which no item holds.
    expect(totalValue(valuation(w, DAY)) + transitValue(w))
      .toBe(OPENING_VALUE);
    expect(transitValue(w)).toBe(SEED_TRANSIT);
    expect(OPENING_VALUE).toBe(1_212_000);
    expect(OPENING_VALUE).toBe(SEED_MOVES.reduce((n, m) =>
      n + m.dir * m.value, 0) + SEED_TRANSIT);
  });

  it("a stock out below the level makes an item low, with the rule's order",
    () => {
      const s = run(STOCK_BLANK, add("LOW-1"), inn("item-1", 12, 31_000),
        out("item-1", 8));
      const mine = (st: StockState) => lowRows(world(st), DAY)
        .filter((r) => r.item.code === "LOW-1");
      const low = mine(s);
      expect(low.map((r) => r.item.code)).toEqual(["LOW-1"]);
      // Level 5, 4 on hand: order to reach twice the level, 10 - 4.
      expect(reorderQty(low[0]!)).toBe(6);
      expect(mine(run(s, inn("item-1", 6, 31_000)))).toEqual([]);
    });

  it("an item with no level is never low", () => {
    const s = run(STOCK_BLANK, add("NO-LVL", { reorder: 0 }));
    const mine = (st: StockState, code: string) => lowRows(world(st), DAY)
      .filter((r) => r.item.code === code);
    expect(mine(s, "NO-LVL")).toEqual([]);
    // A new item with a level and nothing on hand is low.
    expect(mine(base(), "NEW-1")).toHaveLength(1);
  });

  it("only HR, the GM and an allowed seat may act", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      const s = seat(role, STOCK_BLANK);
      expect(reduceStock(s, add("X-1")).stock).toBe(s.stock);
    }
    const ro = { ...seat("hr", STOCK_BLANK), readOnly: true };
    expect(reduceStock(ro, add("X-1")).stock).toBe(ro.stock);
  });

  it("is plain data (kept and compared as JSON)", () => {
    expect(() => JSON.stringify(run(base(), inn("item-1", 1, 5))))
      .not.toThrow();
  });
});
