// @vitest-environment node
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { accountLines, buildLedger } from "../../src/ledger/derive";
import type { LedgerEvent } from "../../src/ledger/state";
import {
  STOCK_BLANK,
  STOCK_INITIAL,
  type Movement,
  type StockState,
  type Transfer,
} from "../../src/stock/model";
import type { MoveAction } from "../../src/stock/plan";
import { avgCost, outValue, roundHalfUp } from "../../src/stock/rules";
import { OPENING_VALUE, SEED_MOVES } from "../../src/stock/seed";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { bookTie, valueLines, varianceSums }
  from "../../src/stock/tie";
import { stockOpening, stockPostings } from "../../src/stock/postings";
import { positionOf, totalValue, valuation, valuationByPlace, world }
  from "../../src/stock/world";
import { AR_REP, EN_REP } from "../../src/stock/wordsRep";

const d = buildDemoData();
const A = "emp-028";
const DAY = d.payCalendar().asOf;
const seat = (role: Role, s: StockState, log: LedgerEvent[] = []):
  DemoState => ({ ...INITIAL, role, stock: s, ledgerLog: log });
const run = (s: StockState, ...as: StockAction[]): StockState =>
  as.reduce((x, a) => reduceStock(seat("hr", x), a).stock, s);
const add = (code: string): StockAction => ({ type: "stk-item-add",
  fields: { code, name: `Item ${code}`, nameAr: "", unit: "each",
    reorder: 0, cat: "office", max: 0, note: "" }, by: A, on: DAY });
const inn = (itemId: string, qty: number, unitCost: number,
  locId = "loc-s1"): MoveAction => ({ type: "stk-in", itemId, qty,
  unitCost, source: "supplier", ref: "Acme", date: DAY, by: A, on: DAY,
  locId });
const out = (itemId: string, qty: number, locId = "loc-s1"): MoveAction =>
  ({ type: "stk-out", itemId, qty, reason: "sale", ref: "INV-1",
    date: DAY, by: A, on: DAY, locId });
const adj = (itemId: string, qty: number, reason: "count-up" |
  "count-down", locId = "loc-s1"): MoveAction => ({ type: "stk-adjust",
  itemId, qty, reason, note: "Counted", unitCost: null, date: DAY, by: A,
  on: DAY, locId });

/** The sum of every stored movement value, by direction. */
const stored = (s: StockState, itemId?: string): number =>
  world(s).moves.filter((m) => itemId === undefined || m.itemId === itemId)
    .reduce((n, m) => n + m.dir * m.value, 0);

const ledgerBooks = (s: StockState): number => {
  const st = { ...INITIAL, stock: s };
  const l = buildLedger({ today: DAY, mode: "B", run: "2026-10",
    runSigned: false, payLines: null, headcounts: new Map<string,
    number>(), settlements: [], claims: [], recon: { loaded: false,
      signed: false, file: null }, log: st.ledgerLog,
  books: stockPostings(st, "B"), opening: stockOpening(st, "B") });
  return Number(accountLines(l.journals, "1320").at(-1)?.running ?? 0n);
};

/** A transfer written into the state with its two movements, as the
 * transfers slice records them (xout now, xin when received). */
function sendXfer(s: StockState, id: string, itemId: string, qty: number,
  from: string, to: string): StockState {
  const pos = positionOf(world(s), itemId, "9999-12-31", from);
  const value = outValue(pos, qty)!;
  const n = s.next.move;
  const mv: Movement = { id: `mov-${n}`, itemId, locId: from, xfer: id,
    po: null, res: null, kind: "xout", date: DAY, qty, dir: -1, value,
    unitCost: null, reason: "", ref: id, note: "", voids: null, by: A,
    on: DAY };
  const x: Transfer = { id, itemId, qty, from, to, date: DAY, value,
    status: "in-transit", recvQty: 0, recvValue: 0, shortValue: 0,
    closed: "", note: "", by: A, on: DAY };
  return { ...s, moves: [...s.moves, mv], xfers: [...s.xfers, x],
    next: { ...s.next, move: n + 1 } };
}

function receiveXfer(s: StockState, id: string, qty: number): StockState {
  const x = s.xfers.find((y) => y.id === id)!;
  const recvValue = qty === x.qty ? x.value
    : Number(roundHalfUp(BigInt(x.value) * BigInt(qty), BigInt(x.qty)));
  const n = s.next.move;
  const mv: Movement = { id: `mov-${n}`, itemId: x.itemId, locId: x.to,
    xfer: id, po: null, res: null, kind: "xin", date: DAY, qty, dir: 1,
    value: recvValue, unitCost: null, reason: "", ref: id, note: "",
    voids: null, by: A, on: DAY };
  return { ...s, moves: [...s.moves, mv], xfers: s.xfers.map((y) =>
    y.id !== id ? y : { ...y, status: "received", recvQty: qty,
      recvValue, shortValue: x.value - recvValue, closed: DAY }),
  next: { ...s.next, move: n + 1 } };
}

const base = (): StockState => run(STOCK_BLANK, add("VAL-1"));

describe("the seeds", () => {
  it("per-place rows, per-item rows and stored values all agree", () => {
    const w = world(STOCK_INITIAL);
    expect(w.items).toHaveLength(31);
    const rows = valuationByPlace(w, DAY);
    const places = rows.reduce((n, r) => n + r.value, 0);
    const items = valuation(w, DAY);
    // The signed sum of the stored seed movement values (the stock at
    // the places); the transfer still on its way is held apart.
    const signed = SEED_MOVES.reduce((n, m) => n + m.dir * m.value, 0);
    expect(places).toBe(signed);
    expect(items.reduce((n, r) => n + r.value, 0)).toBe(signed);
    expect(totalValue(items)).toBe(signed);
    for (const it of w.items) {
      expect(rows.filter((r) => r.item.id === it.id)
        .reduce((n, r) => n + r.value, 0), it.id)
        .toBe(stored(STOCK_INITIAL, it.id));
    }
    // The opening count is in the books as the demo opening (G2).
    const t = bookTie(w, DAY, OPENING_VALUE);
    expect(t.transit).toBe(OPENING_VALUE - signed);
    expect(t).toMatchObject({ total: OPENING_VALUE,
      inBooks: OPENING_VALUE, agrees: true });
    expect(places + t.transit).toBe(1_212_000);
    expect(OPENING_VALUE).toBe(1_212_000);
  });
});

describe("rows sum the stored values", () => {
  it("random in/out/adjust never drifts, per item or per place", () => {
    const step = fc.record({ kind: fc.constantFrom("in", "out", "up",
      "down"), item: fc.constantFrom("item-1", "item-2"),
    qty: fc.integer({ min: 1, max: 40 }), cost: fc.integer({ min: 1,
      max: 5_000 }), loc: fc.constantFrom("loc-s1", "loc-s2", "loc-s3") });
    fc.assert(fc.property(fc.array(step, { maxLength: 30 }), (steps) => {
      let s = run(STOCK_BLANK, add("VAL-1"), add("VAL-2"));
      for (const x of steps) {
        const a = x.kind === "in" ? inn(x.item, x.qty, x.cost, x.loc)
          : x.kind === "out" ? out(x.item, x.qty, x.loc)
            : adj(x.item, x.qty, x.kind === "up" ? "count-up"
              : "count-down", x.loc);
        s = run(s, a);
      }
      const w = world(s);
      const rows = valuationByPlace(w, DAY);
      for (const r of rows) {
        expect(r.qty).toBeGreaterThanOrEqual(0);
        expect(r.avg).toBe(avgCost({ qty: r.qty, value: r.value }));
        if (r.qty === 0) expect(r.value).toBe(0);
      }
      expect(rows.reduce((n, r) => n + r.value, 0)).toBe(stored(s));
      expect(totalValue(valuation(w, DAY))).toBe(stored(s));
      for (const it of ["item-1", "item-2"]) {
        expect(rows.filter((r) => r.item.id === it)
          .reduce((n, r) => n + r.value, 0)).toBe(stored(s, it));
      }
      const t = bookTie(w, DAY, 0);
      expect(t.total).toBe(stored(s));
      expect(Number.isInteger(t.total)).toBe(true);
    }), { numRuns: 60 });
  });

  it("report rows hold only whole numbers (no float)", () => {
    const s = run(base(), inn("item-1", 7, 333), inn("item-1", 3, 1_001),
      out("item-1", 4), inn("item-1", 5, 17, "loc-s2"));
    const lines = valueLines(world(s), DAY);
    expect(lines.length).toBeGreaterThan(5);
    for (const r of valuationByPlace(world(s), DAY)) {
      for (const n of [r.qty, r.avg, r.value, r.reserved]) {
        expect(Number.isSafeInteger(n)).toBe(true);
      }
    }
  });

  it("sorts by item then place", () => {
    const s = run(base(), inn("item-1", 2, 100, "loc-s2"),
      inn("item-1", 2, 100));
    const codes = valueLines(world(s), DAY).map((l) => l.kind === "place"
      ? `${l.item.code}/${l.row.place.code}` : l.item.code);
    expect(codes).toEqual([...codes].sort());
  });
});

describe("average cost per item and place", () => {
  it("is value over quantity, half up, per place", () => {
    const s = run(base(), inn("item-1", 3, 100), inn("item-1", 1, 101),
      inn("item-1", 2, 7, "loc-s2"));
    const at = (l: string) => positionOf(world(s), "item-1", DAY, l);
    expect(at("loc-s1")).toEqual({ qty: 4, value: 401 });
    expect(avgCost(at("loc-s1"))).toBe(100);
    expect(avgCost({ qty: 2, value: 3 })).toBe(2);
    expect(avgCost(at("loc-s2"))).toBe(7);
  });

  it("the last unit takes the remaining fils: no residue", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 12 }),
      fc.integer({ min: 1, max: 9_999 }), (qty, cost) => {
        let s = run(base(), inn("item-1", qty, cost),
          inn("item-1", 1, cost + 1));
        const total = stored(s, "item-1");
        let taken = 0;
        for (let i = 0; i < qty + 1; i++) {
          const before = stored(s, "item-1");
          s = run(s, out("item-1", 1));
          taken += before - stored(s, "item-1");
        }
        expect(taken).toBe(total);
        expect(positionOf(world(s), "item-1")).toEqual({ qty: 0,
          value: 0 });
      }), { numRuns: 40 });
  });

  it("refuses negative stock", () => {
    const s = run(base(), inn("item-1", 3, 100));
    expect(run(s, out("item-1", 4))).toBe(s);
    expect(run(s, out("item-1", 1, "loc-s2"))).toBe(s);
  });
});

describe("stock in transit", () => {
  const stocked = (): StockState => run(base(), inn("item-1", 10, 1_000),
    inn("item-1", 10, 2_000));

  it("leaves the places and enters the transit line, total unchanged",
    () => {
      const s0 = stocked();
      const s1 = sendXfer(s0, "xfer-1", "item-1", 10, "loc-s1", "loc-s2");
      const t0 = bookTie(world(s0), DAY, 0);
      const t1 = bookTie(world(s1), DAY, 0);
      const v = s1.xfers[0]!.value;
      expect(v).toBe(15_000);
      expect(t1.places).toBe(t0.places - v);
      expect(positionOf(world(s1), "item-1", DAY).value)
        .toBe(positionOf(world(s0), "item-1", DAY).value - v);
      expect(t1.transit).toBe(v);
      expect(t1.total).toBe(t0.total);
      const rows = valueLines(world(s1), DAY);
      expect(rows.filter((r) => r.kind === "transit")).toHaveLength(1);
    });

  it("a short receipt lowers the total by exactly the short value", () => {
    const s1 = sendXfer(stocked(), "xfer-1", "item-1", 10, "loc-s1",
      "loc-s2");
    const s2 = receiveXfer(s1, "xfer-1", 8);
    const x = s2.xfers[0]!;
    expect(x.shortValue).toBe(3_000);
    const t1 = bookTie(world(s1), DAY, 0);
    const t2 = bookTie(world(s2), DAY, 0);
    expect(t2.transit).toBe(0);
    expect(t2.total).toBe(t1.total - x.shortValue);
  });
});

describe("the bridge agrees with account 1320", () => {
  it("in, out, a short transfer and a count", () => {
    // From the seed: its transfer on the way is part of the opening.
    let s = run(STOCK_INITIAL, add("VAL-1"), inn("item-1", 10, 1_000),
      inn("item-1", 10, 2_000));
    s = sendXfer(s, "xfer-3", "item-1", 10, "loc-s1", "loc-s2");
    // Sent but not received: the transfer posts nothing.
    expect(bookTie(world(s), DAY, ledgerBooks(s)).agrees).toBe(true);
    s = receiveXfer(s, "xfer-3", 8);
    s = run(s, out("item-1", 2), adj("item-1", 1, "count-down"),
      adj("item-1", 1, "count-up", "loc-s2"));
    const books = ledgerBooks(s);
    const t = bookTie(world(s), DAY, books);
    expect(t.agrees).toBe(true);
    expect(t.inBooks).toBe(books);
    expect(t.opening).toBe(OPENING_VALUE);
    // The opening count (the demo opening, G2), then 30,000 in, 3,000
    // lost in transit, 3,000 sold, 1,500 counted short, 1,500 counted
    // over at the destination.
    expect(books).toBe(OPENING_VALUE + 24_000);
    expect(bookTie(world(s), DAY, books + 1).agrees).toBe(false);
  });
});

describe("variance sums", () => {
  it("splits gains from losses", () => {
    expect(varianceSums([{ variance: 3, value: 300 },
      { variance: -2, value: -150 }, { variance: 0, value: 0 },
      { variance: null, value: 0 }])).toEqual({ gainUnits: 3,
      lostUnits: 2, gainValue: 300, lostValue: 150 });
  });
});

describe("the words", () => {
  const holes = (x: string): string[] => [...x.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1]!).sort();
  it("have the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR_REP).sort()).toEqual(Object.keys(EN_REP).sort());
    for (const k of Object.keys(EN_REP) as (keyof typeof EN_REP)[]) {
      expect(AR_REP[k]).not.toBe("");
      expect(holes(AR_REP[k])).toEqual(holes(EN_REP[k]));
    }
  });
  it("never say approved", () => {
    for (const v of Object.values(EN_REP)) expect(v).not.toMatch(/approv/i);
  });
});
