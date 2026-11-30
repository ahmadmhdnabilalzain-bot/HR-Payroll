// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { DEFAULT_LOC } from "../../src/stock/model";
import { planMove } from "../../src/stock/plan";
import { NO_PURCHASE, purchasePort, setPurchasePort,
  type IncomingLine, type PurchasePort } from "../../src/stock/ports";
import { stockPostings } from "../../src/stock/postings";
import { incomingLines, incomingMap, lowList } from
  "../../src/stock/reorder";
import { reduceStock, type StockAction } from "../../src/stock/state";
import { lowItems } from "../../src/stock/work";
import { sayIn } from "../../src/stock/words";
import { AR_REO, EN_REO } from "../../src/stock/wordsReorder";
import { reorderQty, world, type ValueRow } from "../../src/stock/world";

const d = buildDemoData();
const hr = personFor(d, "hr");
const DAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });

interface Walk { s: DemoState; trail: string[]; said: string[] }
function go(w: Walk, a: StockAction): Walk {
  const before = as("hr", w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action], said: entry === null ? w.said : [...w.said,
    entry.summary] };
}
// The demo seeds two requests; these tests walk one raised from nothing.
const NONE: DemoState = { ...INITIAL, stock: { ...INITIAL.stock,
  reqs: [], next: { ...INITIAL.stock.next, req: 1 } } };
const start = (): Walk => ({ s: NONE, trail: [], said: [] });
const item = (code: string, reorder: number, max = 0): StockAction => ({
  type: "stk-item-add", fields: { code, name: `Walk ${code}`, nameAr: "",
    unit: "each", cat: "office", reorder, max, note: "" }, by: hr, on: DAY });
const inn = (id: string, qty: number, unitCost: number): StockAction =>
  ({ type: "stk-in", itemId: id, qty, unitCost, source: "supplier",
    ref: "Acme Supplies", date: DAY, by: hr, on: DAY });
const line = (over: Partial<IncomingLine> = {}): IncomingLine => ({
  poId: "po-1", poNumber: "PO-0001", lineId: "l-1", itemCode: "RO-1",
  supplier: "Acme Supplies", qty: 20, expected: "", unitCost: 500,
  ...over });
const fake = (lines: IncomingLine[]): PurchasePort => ({ id: "purchase",
  present: true, incoming: () => lines,
  requisition: (_h, l, by, on) => ({ type: "fake-req", l, by, on }) });
const rcv = (id: string, qty: number, over: Record<string, unknown> = {}):
  StockAction => ({ type: "stk-in", itemId: id, qty, unitCost: 500,
  source: "purchase", ref: "PO-0001", date: DAY, by: hr, on: DAY,
  po: { id: "po-1", line: "l-1", no: "PO-0001" }, ...over }) as StockAction;
const host = (w: Walk) => as("hr", w.s);
const all = (w: Walk) => lowList(host(w), world(w.s.stock), DAY);
// The seed has low rows of its own: these tests look at their own item.
const low = (w: Walk) => all(w).filter((r) => r.row.item.code === "RO-1");
const codes = (l: { row: ValueRow }[]): string[] =>
  l.map((r) => r.row.item.code);

beforeEach(() => setPurchasePort(NO_PURCHASE));
afterEach(() => setPurchasePort(NO_PURCHASE));

describe("reorder quantity", () => {
  const row = (reorder: number, max: number, qty: number): ValueRow => ({
    item: { id: "x", code: "X", name: "X", nameAr: "", unit: "each",
      cat: "office", reorder, max, note: "", by: "", on: "" }, qty,
    avg: 0, value: 0 });
  it("orders up to the max, or twice the level, less free and coming",
    () => {
      expect(reorderQty(row(10, 50, 8), 8, 0)).toBe(42);
      expect(reorderQty(row(10, 50, 8), 5, 7)).toBe(38);
      expect(reorderQty(row(10, 0, 8), 8, 0)).toBe(12);
      expect(reorderQty(row(10, 0, 8), 8, 12)).toBe(1);
    });
});

describe("the low list", () => {
  it("lists the three low seed rows, with the fallback and a port",
    () => {
      const w = start();
      const want = ["TON-K1", "HND-SP", "NTB-A5"];
      const ids = ["item-s2", "item-s20", "item-s8"];
      const same = (l: { row: ValueRow }[]): void => {
        expect(codes(l).sort()).toEqual([...want].sort());
        expect(l.map((r) => r.row.item.id).sort()).toEqual([...ids].sort());
      };
      same(all(w));
      expect(lowItems(INITIAL, DAY)).toHaveLength(3);
      // NTB-A5 is low only because a hold of 8 keeps units back.
      expect(all(w).find((r) => r.row.item.code === "NTB-A5"))
        .toMatchObject({ held: 8 });
      setPurchasePort(fake([]));
      same(all(w));
      expect(lowItems(INITIAL, DAY)).toHaveLength(3);
      setPurchasePort(fake([line({ itemCode: "TON-K1", qty: 20 })]));
      expect(codes(all(w)).sort()).toEqual(["HND-SP", "NTB-A5"]);
    });

  it("uses free stock: units held for someone do not count", () => {
    let w = go(go(start(), item("RO-1", 13)), inn("item-1", 15, 500));
    expect(low(w)).toEqual([]);
    const stock = { ...w.s.stock, res: [{ id: "res-1", itemId: "item-1",
      locId: DEFAULT_LOC, qty: 3, ref: "Job 9", date: DAY, until: "",
      status: "held" as const, closed: "", by: hr, on: DAY }] };
    w = { ...w, s: { ...w.s, stock } };
    const [r] = low(w);
    expect(r).toMatchObject({ held: 3, free: 12, incoming: 0,
      requested: 0, suggest: 14 });
    expect(lowItems(w.s, DAY).map((x) => x.item.code)).toContain("RO-1");
  });

  it("counts incoming units from the port, less what is received", () => {
    let w = go(go(start(), item("RO-1", 10)), inn("item-1", 8, 500));
    expect(low(w)[0]?.suggest).toBe(12);
    setPurchasePort(fake([line(), line({ lineId: "l-2", qty: 5 }),
      line({ lineId: "l-3", itemCode: "OTHER", qty: 9 })]));
    expect(incomingMap(host(w), world(w.s.stock)).get("RO-1")).toBe(25);
    expect(low(w)).toEqual([]);
    w = go(w, rcv("item-1", 20, { po: { id: "po-1", line: "l-1",
      no: "PO-0001" } }));
    expect(incomingMap(host(w), world(w.s.stock)).get("RO-1")).toBe(5);
    expect(incomingLines(host(w), world(w.s.stock))
      .map((l) => l.lineId)).toEqual(["l-2", "l-3"]);
  });

  it("shows the max in the order and counts open requested units", () => {
    let w = go(go(start(), item("RO-1", 10, 30)), inn("item-1", 8, 500));
    expect(low(w)[0]?.suggest).toBe(22);
    w = go(w, { type: "stk-req-raise", lines: [{ itemId: "item-1",
      qty: 22 }], via: "stock", date: DAY, by: hr, on: DAY });
    expect(low(w)[0]).toMatchObject({ requested: 22, suggest: 22 });
    w = go(w, { type: "stk-req-close", id: "req-1", by: hr, on: DAY });
    expect(low(w)[0]?.requested).toBe(0);
  });

  it("refuses a max that is not above the level", () => {
    const w = go(start(), item("RO-1", 10, 10));
    expect(w.s.stock.items).toHaveLength(0);
    expect(go(start(), item("RO-2", 10, 11)).s.stock.items).toHaveLength(1);
  });
});

describe("reorder requests", () => {
  const raise = (via: "stock" | "purchase", lines = [{ itemId: "item-1",
    qty: 4 }], date = DAY): StockAction => ({ type: "stk-req-raise",
    lines, via, date, by: hr, on: DAY });
  const base = (): Walk => go(start(), item("RO-1", 10));

  it("is kept by stock when purchase is absent, and closes once", () => {
    expect(purchasePort().present).toBe(false);
    let w = go(base(), raise("stock"));
    expect(w.s.stock.reqs).toMatchObject([{ id: "req-1", via: "stock",
      status: "open", lines: [{ itemId: "item-1", qty: 4 }] }]);
    expect(w.s.stock.next.req).toBe(2);
    w = go(w, { type: "stk-req-close", id: "req-1", by: hr, on: DAY });
    expect(w.s.stock.reqs[0]?.status).toBe("closed");
    const again = go(w, { type: "stk-req-close", id: "req-1", by: hr,
      on: DAY });
    expect(again.s.stock).toBe(w.s.stock);
    expect(go(w, { type: "stk-req-close", id: "req-9", by: hr, on: DAY })
      .s.stock).toBe(w.s.stock);
  });

  it("is kept with via purchase when a port takes it", () => {
    const p = fake([]);
    setPurchasePort(p);
    const w = go(base(), raise("purchase"));
    expect(w.s.stock.reqs[0]?.via).toBe("purchase");
    expect(p.requisition(w.s, [], hr, DAY)).toMatchObject({
      type: "fake-req" });
  });

  it("refuses empty, unknown, zero, repeated, future and bad days", () => {
    const w = base();
    for (const a of [raise("stock", []), raise("stock", [{
      itemId: "ghost", qty: 1 }]), raise("stock", [{ itemId: "item-1",
      qty: 0 }]), raise("stock", [{ itemId: "item-1", qty: 1.5 }]),
    raise("stock", [{ itemId: "item-1", qty: 1 }, { itemId: "item-1",
      qty: 1 }]), raise("stock", undefined, "2999-01-01"),
    raise("stock", undefined, "not-a-day")]) {
      expect(go(w, a).s.stock).toBe(w.s.stock);
    }
  });

  it("writes audit lines with counts only", () => {
    let w = go(base(), raise("purchase", [{ itemId: "item-1", qty: 4 },
      { itemId: "item-s1", qty: 6 }]));
    w = go(w, { type: "stk-req-close", id: "req-1", by: hr, on: DAY });
    expect(w.trail.slice(-2)).toEqual(["pay.stock-req-raised",
      "pay.stock-req-closed"]);
    const [a, c] = w.said.slice(-2);
    expect(a).toContain("2 item lines, 10 units");
    expect(a).toContain("Purchase");
    expect(c).toContain("req-1");
    expect(`${a} ${c}`).not.toMatch(/AED|\d,\d{3}|\d\.\d{2}/);
  });
});

describe("receipts from purchase orders", () => {
  const base = (): Walk => go(start(), item("RO-1", 10));
  const ports = (): void => setPurchasePort(fake([line()]));

  it("books a receipt and frees nothing until taken back", () => {
    ports();
    const w = go(base(), rcv("item-1", 12));
    expect(w.s.stock.moves).toHaveLength(1);
    expect(w.s.stock.moves[0]).toMatchObject({ po: { id: "po-1",
      line: "l-1" }, reason: "purchase", qty: 12 });
    expect(incomingLines(host(w), world(w.s.stock))[0]?.qty).toBe(8);
  });

  it("refuses more than is still to come (po-over)", () => {
    ports();
    const w = go(base(), rcv("item-1", 12));
    const s = w.s.stock;
    const p = planMove(s, [], rcv("item-1", 9) as never,
      purchasePort().incoming(w.s));
    expect(p).toEqual({ ok: false, why: "po-over" });
    expect(go(w, rcv("item-1", 9)).s.stock).toBe(w.s.stock);
    expect(go(w, rcv("item-1", 8)).s.stock.moves).toHaveLength(2);
  });

  it("refuses an unknown line, another item's line (po-unknown)", () => {
    ports();
    const w = base();
    const bad = rcv("item-1", 1, { po: { id: "po-9", line: "l-1",
      no: "X" } });
    expect(planMove(w.s.stock, [], bad as never,
      purchasePort().incoming(w.s))).toEqual({ ok: false,
      why: "po-unknown" });
    expect(go(w, bad).s.stock).toBe(w.s.stock);
    const other = go(w, item("RO-2", 5));
    expect(go(other, rcv("item-2", 1)).s.stock).toBe(other.s.stock);
  });

  it("refuses a receipt when purchase is absent", () => {
    const w = base();
    expect(go(w, rcv("item-1", 1)).s.stock).toBe(w.s.stock);
    expect(planMove(w.s.stock, [], rcv("item-1", 1) as never, []))
      .toEqual({ ok: false, why: "po-unknown" });
  });

  it("frees the line again when the receipt is taken back", () => {
    ports();
    let w = go(base(), rcv("item-1", 20));
    expect(incomingLines(host(w), world(w.s.stock))).toEqual([]);
    w = go(w, { type: "stk-void", id: "mov-1", note: "Wrong delivery",
      date: DAY, by: hr, on: DAY });
    expect(w.s.stock.moves).toHaveLength(2);
    expect(incomingLines(host(w), world(w.s.stock))[0]?.qty).toBe(20);
  });

  it("posts the same journal as any stock in", () => {
    ports();
    const a = go(base(), rcv("item-1", 6));
    const b = go(base(), inn("item-1", 6, 500));
    const shape = (w: Walk) => stockPostings(w.s, "B").map((p) => ({
      date: p.date, lines: p.lines }));
    expect(shape(a)).toEqual(shape(b));
    expect(shape(a)[0]?.lines.map((l) => l.account)).toEqual(["1320",
      "2020"]);
    expect(a.trail.at(-1)).toBe("pay.stock-in");
  });
});

describe("the words", () => {
  const holes = (t: string): string[] =>
    [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("have the same keys and placeholders in English and Arabic", () => {
    expect(Object.keys(AR_REO).sort()).toEqual(Object.keys(EN_REO).sort());
    for (const k of Object.keys(EN_REO) as (keyof typeof EN_REO)[]) {
      expect(holes(AR_REO[k]), k).toEqual(holes(EN_REO[k]));
      expect(AR_REO[k].trim(), k).not.toBe("");
    }
  });
  it("use only the module's key prefixes", () => {
    for (const k of Object.keys(EN_REO)) {
      expect(/^(reo|rcv)\.|^why\.(po-unknown|po-over|bad-max|req-bad|req-gone)$/
        .test(k), k).toBe(true);
    }
  });
  it("never say approved, and reach the page words", () => {
    for (const lang of ["en", "ar"] as const) {
      expect(sayIn(lang)("reo.raise.stock")).not.toBe("reo.raise.stock");
    }
    expect(JSON.stringify(EN_REO).toLowerCase()).not.toContain("approved");
  });
});
