// @vitest-environment node
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { auditRes } from "../../src/stock/auditRes";
import { freeExplanation, heldExplanation } from "../../src/stock/explainRes";
import { STOCK_BLANK, type StockState } from "../../src/stock/model";
import { planMove, takeOut, type MoveAction, type Why }
  from "../../src/stock/plan";
import { planRes, type ResAction } from "../../src/stock/reserve";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { sayIn } from "../../src/stock/words";
import { AR_RES, EN_RES } from "../../src/stock/wordsRes";
import { isLive, positionOf, reservedQty, world } from "../../src/stock/world";

const A = "emp-028";
const DAY = "2026-10-27";
const P1 = "loc-s1";
const P2 = "loc-s2";
const seat = (s: StockState): DemoState => ({ ...INITIAL, role: "hr",
  stock: s });
const run = (s: StockState, ...as: StockAction[]): StockState =>
  as.reduce((x, a) => reduceStock(seat(x), a).stock, s);

const add: StockAction = { type: "stk-item-add", by: A, on: DAY,
  fields: { code: "RES-1", name: "Res item", nameAr: "", unit: "each",
    reorder: 0, cat: "office", max: 0, note: "" } };
const inn = (qty: number, locId = P1): MoveAction => ({ type: "stk-in",
  itemId: "item-1", qty, unitCost: 1_000, source: "supplier", ref: "Acme",
  date: DAY, by: A, on: DAY, locId });
const out = (qty: number, resId?: string, locId = P1): MoveAction =>
  ({ type: "stk-out", itemId: "item-1", qty, reason: "sale",
    ref: "INV-1", date: DAY, by: A, on: DAY, locId,
    ...(resId === undefined ? {} : { resId }) });
const hold = (qty: number, until = "", locId = P1, ref = "Job 1"):
  ResAction => ({ type: "stk-res-add", itemId: "item-1", locId, qty,
  ref, until, date: DAY, by: A, on: DAY });
const release = (id: string): ResAction => ({ type: "stk-res-release",
  id, date: DAY, by: A, on: DAY });
const adj = (qty: number, reason: "written-off" | "count-down" |
  "damaged"): MoveAction => ({ type: "stk-adjust", itemId: "item-1", qty,
  reason, note: "Because", unitCost: null, date: DAY, by: A, on: DAY });

const why = (s: StockState, a: MoveAction): Why | null => {
  const r = planMove(s, [], a);
  return r.ok ? null : r.why;
};
/** 10 on hand, 6 held (res-1). */
const ten = (): StockState => run(STOCK_BLANK, add, inn(10), hold(6));

describe("a hold is enforced, not advisory", () => {
  it("refuses an out that cuts into the held units", () => {
    const s = ten();
    expect(why(s, out(5))).toBe("reserved");
    expect(why(s, out(4))).toBeNull();
    expect(run(s, out(5)).moves).toHaveLength(1);
    expect(run(s, out(4)).moves).toHaveLength(2);
  });

  it("lets an out carry its own hold, up to the hold", () => {
    const s = ten();
    expect(why(s, out(6, "res-1"))).toBeNull();
    expect(why(s, out(7, "res-1"))).toBe("res-bad");
    const t = run(s, out(6, "res-1"));
    expect(t.res[0]?.status).toBe("used");
    expect(t.res[0]?.closed).toBe(DAY);
    expect(positionOf(world(t), "item-1").qty).toBe(4);
  });

  it("refuses the same hold used twice", () => {
    const t = run(ten(), out(3, "res-1"));
    expect(why(t, out(1, "res-1"))).toBe("res-bad");
  });

  it("refuses a hold of another place or item", () => {
    const s = run(ten(), inn(5, P2));
    expect(why(s, out(1, "res-1", P2))).toBe("res-bad");
    expect(why(s, out(1, "nope"))).toBe("res-bad");
  });

  it("refuses every other way stock can leave", () => {
    const s = ten();
    expect(why(s, adj(5, "count-down"))).toBe("reserved");
    expect(why(s, adj(5, "written-off"))).toBe("reserved");
    expect(why(s, adj(5, "damaged"))).toBe("reserved");
    expect(why(s, adj(4, "written-off"))).toBeNull();
    const dispatch = (q: number) => takeOut(s, "item-1", P1, q, DAY);
    expect(dispatch(5)).toEqual({ ok: false, why: "reserved" });
    expect(dispatch(4).ok).toBe(true);
  });

  it("refuses taking back a stock in that dips below the holds", () => {
    const s = run(STOCK_BLANK, add, inn(4), inn(6), hold(6));
    const r = planMove(s, [], { type: "stk-void", id: "mov-2",
      note: "Wrong", date: DAY, by: A, on: DAY });
    expect(r).toEqual({ ok: false, why: "reserved" });
    const ok = planMove(s, [], { type: "stk-void", id: "mov-1",
      note: "Wrong", date: DAY, by: A, on: DAY });
    expect(ok.ok).toBe(true);
  });

  it("a hold in one place does not block another place", () => {
    const s = run(ten(), inn(5, P2));
    expect(why(s, out(5, undefined, P2))).toBeNull();
    expect(why(s, out(5))).toBe("reserved");
  });
});

describe("creating and releasing holds", () => {
  it("refuses a hold larger than the free stock", () => {
    const s = ten();
    const r = planRes(s, hold(5));
    expect(r).toEqual({ ok: false, why: "reserved" });
    expect(planRes(s, hold(4)).ok).toBe(true);
    expect(planRes(s, hold(1, "", P2))).toEqual({ ok: false,
      why: "reserved" });
  });

  it("checks every field", () => {
    const s = ten();
    const w = (a: Parameters<typeof planRes>[1]) => { const r = planRes(s, a);
      return r.ok ? null : r.why; };
    expect(w({ ...hold(1), itemId: "x" } as ResAction)).toBe("bad-item");
    expect(w(hold(1, "", "nowhere"))).toBe("bad-place");
    expect(w(hold(0))).toBe("bad-qty");
    expect(w(hold(1.5))).toBe("bad-qty");
    expect(w(hold(1, "", P1, "  \u0007 "))).toBe("need-ref");
    expect(w(hold(1, "2026-10-26"))).toBe("bad-until");
    expect(w(hold(1, "2026-02-30"))).toBe("bad-until");
    expect(w(hold(1, DAY))).toBeNull();
    expect(w({ ...hold(1), date: "nope" })).toBe("bad-date");
    expect(w({ ...hold(1), date: "2026-10-28" })).toBe("future");
    expect(w(release("res-9"))).toBe("res-gone");
  });

  it("makes res-N ids, bumps the counter, never deletes", () => {
    const s = run(ten(), hold(2, "", P1, "Job 2"));
    expect(s.res.map((r) => r.id)).toEqual(["res-1", "res-2"]);
    expect(s.next.res).toBe(3);
    const t = run(s, release("res-1"));
    expect(t.res).toHaveLength(2);
    expect(t.res[0]).toMatchObject({ status: "released", closed: DAY });
    expect(run(t, release("res-1"))).toEqual(t);
  });

  it("a release returns the units to free", () => {
    const s = ten();
    expect(why(s, out(5))).toBe("reserved");
    const t = run(s, release("res-1"));
    expect(why(t, out(5))).toBeNull();
    expect(reservedQty(world(t), "item-1", DAY)).toBe(0);
  });

  it("an expired hold stops blocking and is not live", () => {
    const s = run(STOCK_BLANK, add, inn(10), hold(6, "2026-10-28"));
    const r = world(s).res[0]!;
    const later = "2026-10-29";
    expect(isLive(r, DAY)).toBe(true);
    expect(isLive(r, later)).toBe(false);
    const t = (day: string) => planMove(s, [], { ...out(5), date: DAY,
      on: day });
    expect(t(DAY).ok).toBe(false);
    expect(t(later).ok).toBe(true);
    expect(r.status).toBe("held");
  });
});

describe("the invariant, over random runs", () => {
  const step = fc.oneof(
    fc.record({ k: fc.constant("in"), n: fc.integer({ min: 1, max: 9 }),
      p: fc.boolean() }),
    fc.record({ k: fc.constant("out"), n: fc.integer({ min: 1, max: 9 }),
      p: fc.boolean() }),
    fc.record({ k: fc.constant("hold"), n: fc.integer({ min: 1, max: 9 }),
      p: fc.boolean() }),
    fc.record({ k: fc.constant("rel"), n: fc.integer({ min: 1, max: 6 }),
      p: fc.boolean() }),
    fc.record({ k: fc.constant("use"), n: fc.integer({ min: 1, max: 6 }),
      p: fc.boolean() }));

  it("on hand never falls below live holds, nor below 0", () => {
    fc.assert(fc.property(fc.array(step, { maxLength: 40 }), (steps) => {
      let s = run(STOCK_BLANK, add);
      for (const x of steps) {
        const loc = x.p ? P1 : P2;
        const id = `res-${x.n}`;
        const a: StockAction = x.k === "in" ? inn(x.n, loc)
          : x.k === "out" ? out(x.n, undefined, loc)
            : x.k === "hold" ? hold(x.n, "", loc)
              : x.k === "rel" ? release(id)
                : out(x.n, id, loc);
        const before = s;
        s = run(s, a);
        if (a.type === "stk-res-add" && s !== before) {
          // created only when it fitted the free stock
          const w = world(before);
          expect(a.qty).toBeLessThanOrEqual(
            positionOf(w, "item-1", "9999-12-31", loc).qty -
            reservedQty(w, "item-1", DAY, loc));
        }
        const w = world(s);
        for (const p of [P1, P2]) {
          const qty = positionOf(w, "item-1", "9999-12-31", p).qty;
          expect(qty).toBeGreaterThanOrEqual(0);
          expect(qty).toBeGreaterThanOrEqual(
            reservedQty(w, "item-1", DAY, p));
        }
      }
    }), { numRuns: 150 });
  });
});

describe("explanations", () => {
  const say = sayIn("en");
  const item = { id: "item-1", code: "RES-1", name: "Res item" } as never;
  const holds = world(ten()).res;
  it("free is on hand less each live hold, and adds up", () => {
    const e = freeExplanation(say, item, "WH-MAIN", 10, holds);
    expect(e.result.value).toMatchObject({ kind: "count", n: 4 });
    expect(e.steps.map((x) => x.op)).toEqual(["add", "less", "total"]);
    const h = heldExplanation(say, item, "WH-MAIN", holds);
    expect(h.result.value).toMatchObject({ kind: "count", n: 6 });
  });
});

describe("audit lines", () => {
  const make = (action: string, area: "pay", subject: never,
    summary: string) => ({ action, area, actorId: A, on: DAY, subject,
    summary });
  const ctx = (s: StockState) => ({ s: { ...INITIAL, stock: s }, d: {},
    make, who: "HR" }) as never;
  it("writes codes and counts, never a value", () => {
    const s = ten();
    const added = auditRes(hold(2), ctx(s));
    expect(added?.action).toBe("pay.stock-res-added");
    expect(added?.summary).toContain("2 units of RES-1");
    const rel = auditRes(release("res-1"), ctx(s));
    expect(rel?.action).toBe("pay.stock-res-released");
    for (const l of [added, rel]) {
      expect(l?.summary).not.toMatch(/AED|\d,\d{3}/);
    }
    expect(auditRes(out(1), ctx(s))).toBeNull();
  });
});

describe("words", () => {
  const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
  it("has Arabic for every English key, with the same placeholders", () => {
    expect(Object.keys(AR_RES).sort()).toEqual(Object.keys(EN_RES).sort());
    for (const k of Object.keys(EN_RES) as (keyof typeof EN_RES)[]) {
      expect(AR_RES[k]).not.toBe("");
      expect(ph(AR_RES[k])).toBe(ph(EN_RES[k]));
    }
  });
  it("never says approved", () => {
    for (const t of Object.values(EN_RES)) expect(t).not.toMatch(/approv/i);
  });
});
