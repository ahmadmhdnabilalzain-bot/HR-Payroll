import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { stockAudit } from "../../src/stock/audit";
import { countLines, countVarianceValue, openCountFor, planClose }
  from "../../src/stock/counts";
import { STOCK_BLANK, type Count, type StockState }
  from "../../src/stock/model";
import { stockPostings } from "../../src/stock/postings";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { AR_CNT, EN_CNT } from "../../src/stock/wordsCount";
import { positionOf, world } from "../../src/stock/world";

const A = "emp-028";
const DAY = "2026-10-27";
const ITEM = "item-1";
const LOC = "loc-s1";
const seat = (s: StockState): DemoState => ({ ...INITIAL, role: "hr",
  stock: s, ledgerLog: [] });
const run = (s: StockState, ...as: StockAction[]): StockState =>
  as.reduce((x, a) => reduceStock(seat(x), a).stock, s);
const inn = (qty: number, unitCost = 8_500): StockAction => ({
  type: "stk-in", itemId: ITEM, qty, unitCost, source: "supplier",
  ref: "Acme", date: DAY, by: A, on: DAY });
const sell = (qty: number): StockAction => ({ type: "stk-out",
  itemId: ITEM, qty, reason: "sale", ref: "INV-1", date: DAY, by: A,
  on: DAY });
const add = (code: string): StockAction => ({ type: "stk-item-add",
  fields: { code, name: `Count ${code}`, nameAr: "", unit: "each",
    reorder: 0, cat: "office", max: 0, note: "" }, by: A, on: DAY });
const start = (ids = [ITEM], locId = LOC): StockAction => ({
  type: "stk-count-start", locId, itemIds: ids, date: DAY, note: "",
  by: A, on: DAY });
const line = (id: string, counted: number, itemId = ITEM): StockAction =>
  ({ type: "stk-count-line", id, itemId, counted, by: A, on: DAY });
const close = (id: string): StockAction => ({ type: "stk-count-close", id,
  date: DAY, by: A, on: DAY });
const qty = (s: StockState): number => positionOf(world(s), ITEM, "9999-12-31",
  LOC).qty;
// Own item, 100 bought into the main store.
const hundred = (): StockState => run(STOCK_BLANK, add("CNT-A4"), inn(100));
const sheet = (s: StockState): Count => s.counts[0]!;

describe("a count reconciles against the freeze", () => {
  it("books nothing when the shelf matched the freeze", () => {
    const s = run(hundred(), start(), sell(30), line("count-1", 100),
      close("count-1"));
    expect(qty(s)).toBe(70);
    expect(sheet(s).status).toBe("closed");
    expect(sheet(s).made).toEqual({});
    expect(s.moves.filter((m) => m.ref === "count-1")).toHaveLength(0);
  });

  it("adjusts only the shortfall from the freeze", () => {
    const s = run(hundred(), start(), sell(30), line("count-1", 95),
      close("count-1"));
    const m = s.moves.find((x) => x.ref === "count-1")!;
    expect([m.dir, m.qty, m.reason]).toEqual([-1, 5, "count-down"]);
    expect(qty(s)).toBe(65);
    expect(sheet(s).made[ITEM]).toBe(m.id);
  });

  it("books a count up at cost and posts Dr 1320 Cr 5520", () => {
    const s = run(hundred(), start(), sell(30), line("count-1", 105),
      close("count-1"));
    const m = s.moves.find((x) => x.ref === "count-1")!;
    expect([m.dir, m.qty, m.reason]).toEqual([1, 5, "count-up"]);
    expect(qty(s)).toBe(75);
    const p = stockPostings(seat(s), "accrual" as never)
      .find((x) => x.id === `auto:stock:mov:${m.id}`)!;
    expect(p.lines.map((l) => [l.account, l.debit > 0n ? "d" : "c"]))
      .toEqual([["1320", "d"], ["5520", "c"]]);
    const dr = p.lines.reduce((n, l) => n + l.debit, 0n);
    expect(dr).toBe(p.lines.reduce((n, l) => n + l.credit, 0n));
    expect(dr).toBe(BigInt(m.value));
    const v = countLines(world(s), sheet(s))[0]!;
    expect(countVarianceValue(v)).toBe(m.value);
    expect([v.since, v.variance, v.systemNow]).toEqual([-30, 5, 75]);
  });

  it("refuses the whole close when movements used the units", () => {
    const s = run(hundred(), start(), line("count-1", 95), sell(98));
    const plan = planClose(s, [], "count-1", DAY, A, DAY);
    expect(plan).toMatchObject({ ok: false, why: "negative",
      itemId: ITEM });
    const after = reduceStock(seat(s), close("count-1")).stock;
    expect(after).toBe(s);
    expect(sheet(after).status).toBe("open");
  });

  it("refuses to close with an uncounted line", () => {
    const s = run(hundred(), start(), sell(1));
    expect(planClose(s, [], "count-1", DAY, A, DAY))
      .toMatchObject({ ok: false, why: "count-uncounted" });
    expect(run(s, close("count-1"))).toBe(s);
  });

  it("allows one open count per place", () => {
    const s = run(hundred(), start());
    expect(run(s, start())).toBe(s);
    expect(run(s, start([ITEM], "loc-s2")).counts).toHaveLength(2);
    expect(openCountFor(world(s), LOC)?.id).toBe("count-1");
    const done = run(s, line("count-1", 100), close("count-1"));
    expect(run(done, start()).counts).toHaveLength(2);
  });

  it("refuses an empty, unknown or duplicate item list", () => {
    const s = hundred();
    expect(run(s, start([]))).toBe(s);
    expect(run(s, start(["nope"]))).toBe(s);
    expect(run(s, start([ITEM, ITEM]))).toBe(s);
    expect(run(s, start([ITEM], "nowhere"))).toBe(s);
  });

  it("checks the counted number", () => {
    const s = run(hundred(), start());
    for (const bad of [-1, 1.5, 1_000_001, Number.NaN]) {
      expect(run(s, line("count-1", bad))).toBe(s);
    }
    const two = run(s, add("CNT-B5"));
    expect(run(two, line("count-1", 0, "item-2"))).toBe(two);
    expect(run(s, line("count-9", 5))).toBe(s);
    const closed = run(s, line("count-1", 100), close("count-1"));
    expect(run(closed, line("count-1", 5))).toBe(closed);
  });

  it("blocks a count down below a live reservation", () => {
    const s0 = run(hundred(), start(), line("count-1", 95));
    const s = { ...s0, res: [{ id: "res-1", itemId: ITEM, locId: LOC,
      qty: 98, ref: "JOB-1", date: DAY, until: "", status: "held" as const,
      closed: "", by: A, on: DAY }] };
    expect(planClose(s, [], "count-1", DAY, A, DAY))
      .toMatchObject({ ok: false, why: "reserved" });
  });

  it("leaves everything but the count after a cancel", () => {
    const s0 = run(hundred(), sell(5));
    const s = run(s0, start(), sell(3), line("count-1", 1),
      { type: "stk-count-cancel", id: "count-1", date: DAY, by: A,
        on: DAY });
    expect(sheet(s).status).toBe("cancelled");
    expect(s.moves).toHaveLength(s0.moves.length + 1);
    expect(run(s, close("count-1"))).toBe(s);
    expect(run(s, line("count-1", 2))).toBe(s);
  });

  it("ends at counted plus movements since, for any sequence", () => {
    const op = fc.oneof(
      fc.integer({ min: 1, max: 40 }).map(inn2),
      fc.integer({ min: 1, max: 60 }).map(sell));
    function inn2(n: number): StockAction { return inn(n, 9_000); }
    fc.assert(fc.property(fc.array(op, { maxLength: 8 }),
      fc.integer({ min: 0, max: 220 }), (ops, counted) => {
        const s = run(hundred(), start(), ...ops);
        const view = countLines(world(s), sheet(s))[0]!;
        const set = run(s, line("count-1", counted));
        const done = run(set, close("count-1"));
        if (done === set) {
          expect(sheet(done).status).toBe("open");
          expect(done.moves).toBe(set.moves);
          return;
        }
        expect(qty(done)).toBe(counted + view.since);
        expect(view.snap).toBe(100);
      }), { numRuns: 80 });
  });
});

describe("count audit lines and words", () => {
  const ctx = (s: StockState) => ({ s: seat(s), d: {} as never,
    who: "Sam", make: (action: string, area: "pay", subject: {
      kind: string; id: string; label: string }, summary: string) =>
      ({ action, area, actorId: A, on: DAY, subject, summary }) } as never);

  it("writes codes and counts, never a value", () => {
    const s = run(hundred(), start(), line("count-1", 95));
    const a = (x: StockAction) => stockAudit(x, ctx(s))!;
    expect(a(start([ITEM], "loc-s2")).action).toBe("pay.stock-count-started");
    const l = a(line("count-1", 95));
    expect(l.action).toBe("pay.stock-count-line");
    expect(l.summary).toContain("CNT-A4");
    expect(l.summary).toContain("95");
    const c = a(close("count-1"));
    expect(c.action).toBe("pay.stock-count-closed");
    expect(c.summary).toContain("1 lines");
    expect(a({ type: "stk-count-cancel", id: "count-1", date: DAY, by: A,
      on: DAY }).action).toBe("pay.stock-count-cancelled");
    expect(stockAudit({ type: "stk-in", itemId: ITEM, qty: 1, unitCost: 1,
      source: "supplier", ref: "x", date: DAY, by: A, on: DAY },
    ctx(s))!.action).toBe("pay.stock-in");
    for (const x of [l, c]) expect(x.summary).not.toMatch(/AED|fils|\d,\d/);
  });

  it("keeps English and Arabic keys and placeholders in step", () => {
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    expect(Object.keys(AR_CNT).sort()).toEqual(Object.keys(EN_CNT).sort());
    for (const k of Object.keys(EN_CNT) as (keyof typeof EN_CNT)[]) {
      expect(ph(AR_CNT[k]), k).toEqual(ph(EN_CNT[k]));
      expect(AR_CNT[k].length, k).toBeGreaterThan(0);
    }
    for (const t of Object.values(EN_CNT)) {
      expect(t).not.toMatch(/approved/i);
    }
  });
});
