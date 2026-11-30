// @vitest-environment node
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import type { LedgerEvent } from "../../src/ledger/state";
import { STOCK_BLANK, type Reservation, type StockState }
  from "../../src/stock/model";
import { placeFieldsOk, reducePlace } from "../../src/stock/places";
import { stockPostings } from "../../src/stock/postings";
import { avgCost } from "../../src/stock/rules";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { EN, AR } from "../../src/stock/words";
import { AR_LOC, EN_LOC } from "../../src/stock/wordsLoc";
import { planXferReceive, planXferSend } from "../../src/stock/xfer";
import { inTransit, positionOf, transitValue, world }
  from "../../src/stock/world";

const d = buildDemoData();
const A = personFor(d, "hr");
const DAY = d.payCalendar().asOf;
const seat = (s: StockState, log: LedgerEvent[] = []): DemoState =>
  ({ ...INITIAL, role: "hr" as Role, stock: s, ledgerLog: log });
const run = (s: StockState, ...as: StockAction[]): StockState =>
  as.reduce((x, a) => reduceStock(seat(x), a).stock, s);

const MAIN = "loc-s1";
const SITE = "loc-s2";
const send = (qty: number, over: Record<string, unknown> = {}):
  StockAction => ({ type: "stk-xfer-send", itemId: "item-1", qty,
  from: MAIN, to: SITE, date: DAY, note: "", by: A, on: DAY,
  ...over }) as StockAction;
const recv = (id: string, qty: number, date = DAY): StockAction =>
  ({ type: "stk-xfer-receive", id, qty, date, by: A, on: DAY });
const cancel = (id: string): StockAction => ({ type: "stk-xfer-cancel", id,
  date: DAY, note: "Changed plan", by: A, on: DAY });
const fields = (code: string, over: Record<string, unknown> = {}) =>
  ({ code, name: `Place ${code}`, nameAr: "", kind: "location" as const,
    parent: MAIN, ...over });
const add = (code: string, over: Record<string, unknown> = {}):
  StockAction => ({ type: "stk-place-add", fields: fields(code, over),
  by: A, on: DAY });

/** One item (item-1, TST-A4) and 60 of it at 8,500 fils in WH-MAIN: the
 * tests make their own stock and lean on no seed. */
const ITEM: StockAction = { type: "stk-item-add", fields: { code: "TST-A4",
  name: "Test paper", nameAr: "", unit: "box", reorder: 0,
  cat: "office", max: 0, note: "" },
by: A, on: DAY };
const stockIn = (qty: number, unitCost: number, locId = MAIN,
  itemId = "item-1"): StockAction => ({ type: "stk-in", itemId, qty,
  unitCost, source: "supplier", ref: "Acme", date: DAY, by: A, on: DAY,
  locId });
const stocked = (): StockState => run(STOCK_BLANK, ITEM,
  stockIn(60, 8_500));

/** Units and value of one item over every place, plus in transit. */
const everywhere = (s: StockState, id = "item-1") => {
  const w = world(s);
  const here = w.places.reduce((n, p) => n + positionOf(w, id,
    "9999-12-31", p.id).value, 0);
  const units = positionOf(w, id).qty;
  const moving = inTransit(w, id).reduce((n, x) => n + x.value, 0);
  return { here, units, moving, all: here + moving };
};

describe("places", () => {
  it("adds a place with a unique code and counts ids", () => {
    const s = run(STOCK_BLANK, add("shelf-b"), add("BIN-9",
      { kind: "bin", parent: "loc-s3" }));
    expect(s.places.map((p) => p.id)).toEqual(["place-1", "place-2"]);
    expect(s.places[0]!.code).toBe("SHELF-B");
    expect(s.next.place).toBe(3);
    expect(reducePlace(s, { type: "stk-place-add", fields:
      fields("WH-MAIN"), by: A, on: DAY })).toBeNull();
    expect(reducePlace(s, { type: "stk-place-add", fields:
      fields("shelf-b"), by: A, on: DAY })).toBeNull();
  });

  it("checks code, name and the kind and parent rules", () => {
    const why = (f: Record<string, unknown>) => {
      const r = placeFieldsOk(STOCK_BLANK, fields("X-1", f), "");
      return r.ok ? null : r.why;
    };
    expect(why({})).toBeNull();
    expect(why({ code: "bad code!" })).toBe("place-code");
    expect(why({ code: "x".repeat(21) })).toBe("place-code");
    expect(why({ name: "  " })).toBe("place-name");
    expect(why({ kind: "warehouse" })).toBe("place-bad-parent");
    expect(why({ kind: "warehouse", parent: null })).toBeNull();
    expect(why({ parent: null })).toBe("place-bad-parent");
    expect(why({ parent: "loc-s3" })).toBe("place-bad-parent");
    expect(why({ kind: "bin", parent: "loc-s3" })).toBeNull();
    expect(why({ kind: "bin", parent: SITE })).toBeNull();
    expect(why({ kind: "bin", parent: "loc-s4" })).toBe("place-bad-parent");
    expect(why({ parent: "nowhere" })).toBe("place-bad-parent");
  });

  it("edits only demo-made places; kind and parent lock once used", () => {
    let s = run(STOCK_BLANK, add("SHELF-B"));
    const edit = (id: string, f: Record<string, unknown>): StockAction =>
      ({ type: "stk-place-edit", id, fields: fields("SHELF-B", f),
        by: A });
    expect(run(s, edit("loc-s3", {})).places).toEqual(s.places);
    s = run(s, edit("place-1", { name: "Renamed", parent: SITE }));
    expect(s.places[0]!.name).toBe("Renamed");
    expect(s.places[0]!.parent).toBe(SITE);
    s = run(s, ITEM, stockIn(2, 100, "place-1"));
    const locked = run(s, edit("place-1", { parent: MAIN }));
    expect(locked.places[0]!.parent).toBe(SITE);
    const r = placeFieldsOk(s, fields("SHELF-B", { parent: MAIN }),
      "place-1");
    expect(r).toEqual({ ok: false, why: "place-used" });
    const again = edit("place-1", { name: "Again", parent: SITE });
    expect(run(s, again).places[0]!.name).toBe("Again");
  });
});

describe("a transfer", () => {
  it("sends: one xout, in transit, the stock leaves the source", () => {
    const s = run(stocked(), send(10));
    const x = s.xfers[0]!;
    expect(x).toMatchObject({ id: "xfer-1", qty: 10, status: "in-transit",
      value: 85_000, recvQty: 0, recvValue: 0, shortValue: 0, closed: "" });
    expect(s.moves).toHaveLength(2);
    expect(s.moves[1]).toMatchObject({ id: "mov-2", kind: "xout",
      dir: -1, locId: MAIN, xfer: "xfer-1", value: 85_000,
      ref: "XFER-1" });
    expect(s.next).toMatchObject({ move: 3, xfer: 2 });
    const w = world(s);
    expect(positionOf(w, "item-1", DAY, MAIN).qty).toBe(50);
    expect(positionOf(w, "item-1", DAY, SITE).qty).toBe(0);
    expect(transitValue(w)).toBe(85_000);
  });

  it("refuses in words: places, size, stock, closed month", () => {
    const why = (a: StockAction) => {
      const r = planXferSend(stocked(), [], a as never);
      return r.ok ? null : r.why;
    };
    expect(why(send(5))).toBeNull();
    expect(why(send(5, { to: MAIN }))).toBe("same-place");
    expect(why(send(5, { to: "nowhere" }))).toBe("bad-place");
    expect(why(send(0))).toBe("bad-qty");
    expect(why(send(5, { itemId: "ghost" }))).toBe("bad-item");
    expect(why(send(61))).toBe("negative");
    expect(why(send(5, { date: "2026-09-15" }))).toBe("closed-month");
    expect(why(send(5, { date: "2099-01-01" }))).toBe("future");
    expect(run(stocked(), send(61)).xfers).toEqual([]);
  });

  it("a reservation blocks a transfer of the held units", () => {
    const hold: Reservation = { id: "res-1", itemId: "item-1", locId: MAIN,
      qty: 55, ref: "Order 7", date: DAY, until: "", status: "held",
      closed: "", by: A, on: DAY };
    const base = stocked();
    const s: StockState = { ...base, res: [hold],
      next: { ...base.next, res: 2 } };
    expect(planXferSend(s, [], send(5) as never)).toMatchObject({
      ok: true });
    expect(planXferSend(s, [], send(6) as never)).toEqual({ ok: false,
      why: "reserved" });
  });

  it("a short receipt keeps every fil: the total drops by the shortage",
    () => {
      let s = run(STOCK_BLANK, { type: "stk-item-add", fields: { code:
        "ODD-1", name: "Odd", nameAr: "", unit: "each", reorder: 0,
      cat: "office", max: 0, note: "" }, by: A, on: DAY },
      { type: "stk-in", itemId: "item-1", qty: 3, unitCost: 100, source:
        "supplier", ref: "A", date: DAY, by: A, on: DAY },
      { type: "stk-in", itemId: "item-1", qty: 4, unitCost: 101, source:
        "supplier", ref: "B", date: DAY, by: A, on: DAY });
      const before = everywhere(s, "item-1");
      expect(before.all).toBe(704);
      s = run(s, send(5, { itemId: "item-1" }));
      const sent = s.xfers[0]!;
      expect(sent.value).toBe(503);
      const mid = everywhere(s, "item-1");
      expect(mid.all).toBe(before.all);
      expect(mid.moving).toBe(503);
      s = run(s, recv("xfer-1", 2));
      const x = s.xfers[0]!;
      expect(x).toMatchObject({ status: "received", recvQty: 2,
        recvValue: 201, shortValue: 302, closed: DAY });
      expect(x.recvValue + x.shortValue).toBe(x.value);
      const after = everywhere(s, "item-1");
      expect(after.moving).toBe(0);
      expect(after.all).toBe(before.all - x.shortValue);
      expect(after.units).toBe(before.units - 3);
      const w = world(s);
      expect(positionOf(w, "item-1", DAY, SITE)).toEqual({ qty: 2,
        value: 201 });
      expect(avgCost(positionOf(w, "item-1", DAY, SITE))).toBe(101);
      expect(positionOf(w, "item-1", DAY, MAIN)).toEqual({ qty: 2,
        value: 201 });
      expect(avgCost(positionOf(w, "item-1", DAY, MAIN))).toBe(101);
    });

  it("receive is bounded, once only, and not before it was sent", () => {
    const s = run(stocked(), send(10));
    const why = (st: StockState, a: StockAction) => {
      const r = planXferReceive(st, [], a as never);
      return r.ok ? null : r.why;
    };
    expect(why(s, recv("xfer-1", 11))).toBe("recv-over");
    expect(why(s, recv("xfer-1", -1))).toBe("bad-qty");
    expect(why(s, recv("nope", 1))).toBe("xfer-gone");
    expect(why(s, recv("xfer-1", 10, "2026-09-15"))).toBe("closed-month");
    expect(why(s, recv("xfer-1", 10, "2099-01-01"))).toBe("future");
    const done = run(s, recv("xfer-1", 10));
    expect(why(done, recv("xfer-1", 1))).toBe("xfer-closed");
    expect(run(done, cancel("xfer-1"))).toEqual(done);
  });

  it("a full receipt moves value to the destination at the same cost",
    () => {
      const s = run(stocked(), send(10), recv("xfer-1", 10));
      expect(s.xfers[0]).toMatchObject({ recvValue: 85_000,
        shortValue: 0 });
      expect(s.moves).toHaveLength(3);
      expect(s.moves[2]).toMatchObject({ kind: "xin", dir: 1, locId: SITE,
        qty: 10, value: 85_000, xfer: "xfer-1" });
      expect(everywhere(s).all).toBe(510_000);
    });

  it("receiving none adds no movement and writes everything off", () => {
    const s = run(stocked(), send(10), recv("xfer-1", 0));
    expect(s.moves).toHaveLength(2);
    expect(s.xfers[0]).toMatchObject({ recvQty: 0, shortValue: 85_000 });
    expect(everywhere(s).all).toBe(510_000 - 85_000);
  });

  it("cancel puts the full quantity and value back at the source", () => {
    const s = run(stocked(), send(10), cancel("xfer-1"));
    expect(s.xfers[0]).toMatchObject({ status: "cancelled",
      closed: DAY });
    expect(s.moves[2]).toMatchObject({ kind: "xin", locId: MAIN, qty: 10,
      value: 85_000, xfer: "xfer-1", note: "Changed plan" });
    expect(positionOf(world(s), "item-1", DAY, MAIN)).toEqual({ qty: 60,
      value: 510_000 });
    expect(s.xfers).toHaveLength(1);
  });

  it("a transfer movement cannot be taken back as a movement", () => {
    const s = run(stocked(), send(10));
    const r = run(s, { type: "stk-void", id: "mov-2", note: "Oops",
      date: DAY, by: A, on: DAY });
    expect(r).toEqual(s);
  });

  it("holds for any split: value never created or lost but by shortage",
    () => {
      fc.assert(fc.property(fc.integer({ min: 1, max: 60 }),
        fc.nat(60), (qty, got0) => {
          const got = Math.min(got0, qty);
          const s = run(stocked(), send(qty), recv("xfer-1", got));
          const x = s.xfers[0]!;
          return x.recvValue + x.shortValue === x.value &&
            everywhere(s).all === 510_000 - x.shortValue &&
            (got === qty) === (x.shortValue === 0);
        }), { numRuns: 60 });
    });
});

describe("what a transfer posts", () => {
  it("dispatch and a full receipt post nothing; a shortage posts once",
    () => {
      const mine = (s: StockState) => stockPostings(seat(s), "B");
      const ids = (s: StockState) => mine(s).map((j) => j.id);
      // Only the stock-in (mov-1) posts; the transfer adds nothing.
      const held = ids(stocked());
      expect(held).toEqual(["auto:stock:mov:mov-1"]);
      const sent = run(stocked(), send(10));
      expect(ids(sent)).toEqual(held);
      expect(ids(run(sent, recv("xfer-1", 10)))).toEqual(held);
      expect(ids(run(sent, cancel("xfer-1")))).toEqual(held);
      const short = mine(run(sent, recv("xfer-1", 4)))
        .filter((j) => !held.includes(j.id));
      expect(short).toHaveLength(1);
      const j = short[0]!;
      expect(j.id).toBe("auto:stock:xfer:xfer-1");
      expect(j.date).toBe(DAY);
      const dr = j.lines.reduce((n, l) => n + l.debit, 0n);
      const cr = j.lines.reduce((n, l) => n + l.credit, 0n);
      expect(dr).toBe(51_000n);
      expect(cr).toBe(dr);
      expect(j.lines.map((l) => l.account + (l.debit > 0n ? "D" : "C")))
        .toEqual(["5520D", "1320C"]);
    });
});

describe("the audit lines", () => {
  const go = (s: DemoState, a: StockAction) => {
    const next = reduce(s, a as Action);
    return { next, entry: next === s ? null
      : auditFor(a as Action, s, d) };
  };
  it("name codes and counts, never a cost", () => {
    let s: DemoState = { ...INITIAL, role: "hr", stock: stocked() };
    const lines: string[] = [];
    const codes: string[] = [];
    for (const a of [add("SHELF-B"), { type: "stk-place-edit", id:
      "place-1", fields: fields("SHELF-B", { name: "Back shelf" }),
    by: A } as StockAction, send(10), recv("xfer-1", 7), send(5),
    cancel("xfer-2")]) {
      const r = go(s, a);
      expect(r.entry).not.toBeNull();
      codes.push(r.entry!.action);
      lines.push(r.entry!.summary);
      s = r.next;
    }
    expect(codes).toEqual(["pay.stock-place-added",
      "pay.stock-place-edited", "pay.stock-xfer-sent",
      "pay.stock-xfer-received", "pay.stock-xfer-sent",
      "pay.stock-xfer-cancelled"]);
    expect(lines[3]).toMatch(/short by 3 units/);
    expect(lines[2]).toMatch(/10 units of TST-A4 from WH-MAIN to WH-SITE/);
    for (const l of lines) expect(l).not.toMatch(/AED|\d,\d{3}|85000/);
  });

  it("a refused step writes no line", () => {
    const r = go({ ...INITIAL, role: "hr", stock: stocked() },
      send(500));
    expect(r.entry).toBeNull();
  });
});

describe("the words", () => {
  const holes = (t: string): string[] =>
    [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(AR_LOC).sort()).toEqual(Object.keys(EN_LOC).sort());
    for (const k of Object.keys(EN_LOC) as (keyof typeof EN_LOC)[]) {
      expect(holes(AR_LOC[k]), k).toEqual(holes(EN_LOC[k]));
      expect(AR_LOC[k].trim(), k).not.toBe("");
    }
  });
  it("are wired in, and never say approved", () => {
    for (const k of Object.keys(EN_LOC) as (keyof typeof EN_LOC)[]) {
      expect(EN[k]).toBe(EN_LOC[k]);
      expect(AR[k]).toBe(AR_LOC[k]);
      expect(EN_LOC[k]).not.toMatch(/approv/i);
    }
  });
});
