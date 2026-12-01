// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { INITIAL, reduce, type Action, type DemoState } from
  "../../src/demo/state";
import { booksPostings } from "../../src/ledger/books";
import { PURCHASE_EMPTY } from "../../src/purchase/model";
import { provideStock, stockPort } from "../../src/purchase/ports";
import { postingsBalance, purchasePostings } from
  "../../src/purchase/postings";
import { stockIntents } from "../../src/purchase/stock-intents";
import { totalValue, valuation, world } from "../../src/stock/world";
import { adapter } from "../../src/wiring/purchase-stock.adapter";
import { attention } from "../../src/wiring/purchase-stock-moves";
import { markerOf } from "../../src/wiring/purchase-stock-reorder";
import { line, order, receive, TODAY } from "./purchase-gr.fixture";

/** Purchase <-> stock adapter: on (installed) and off (uninstalled). */
// MRK-WB (item-s12): 14 sets at AED 16.00, all at the default store.
const SEED_QTY = 14;
const SEED_VALUE = 22_400;
const run = (s: DemoState, ...as: unknown[]): DemoState =>
  as.reduce<DemoState>((x, a) => reduce(x, a as Action), s);

const base = (): DemoState => ({ ...INITIAL, role: "hr", seatGrants: [],
  readOnly: false, purchase: { ...PURCHASE_EMPTY, orders: [order({
    lines: [line("ol-1", { description: "Markers", qtyMilli: 10_000,
      unitFils: 9_000, itemId: "item-s12", account: "6110" }),
    line("ol-2", { description: "Chairs", qtyMilli: 2_000,
      unitFils: 50_000, itemId: null, account: "6110" })] })] } });

const got = (s: DemoState, id: string) => world(s.stock).moves
  .filter((m) => m.ref === id);
const IN = "gr:grn-1:ol-1";
const out = (qty: number, date = "2026-11-26") => ({ type: "stk-out",
  itemId: "item-s12", qty, reason: "used", ref: "Office use", date,
  by: "emp-028", on: TODAY });

beforeEach(() => adapter.install());
afterEach(() => adapter.uninstall());

describe("purchase to stock, stock on", () => {
  it("installs the real port", () => {
    expect(stockPort().on).toBe(true);
    expect(stockPort().account).toBe("1320");
    expect(stockPort().hasItem("item-s12")).toBe(true);
    expect(stockPort().hasItem("item-99")).toBe(false);
  });

  it("a receipt moves stock in once, at the line price", () => {
    const s = run(base(), receive([["ol-1", 10_000], ["ol-2", 2_000]]));
    expect(s.purchase.receipts).toHaveLength(1);
    const m = got(s, IN);
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ kind: "in", qty: 10, value: 90_000,
      unitCost: 9_000, reason: "supplier", date: "2026-11-25" });
    expect(stockIntents(s)).toHaveLength(1);
    expect(world(s.stock).moves.filter((x) => x.ref.startsWith("gr:")))
      .toHaveLength(1);
  });

  it("is idempotent: a later receipt step never doubles a move", () => {
    const s1 = run(base(), receive([["ol-1", 4_000]]));
    const s2 = run(s1, receive([["ol-1", 6_000]], { date: "2026-11-26" }));
    expect(got(s2, IN)).toHaveLength(1);
    expect(got(s2, "gr:grn-2:ol-1")).toHaveLength(1);
    const again = run(s2, { type: "pur-gr-undo", id: "nope", by: "emp-028" });
    expect(world(again.stock).moves).toEqual(world(s2.stock).moves);
    expect(attention(s2)).toEqual({ unmoved: [], orphans: [] });
  });

  it("valuation equals the movement values", () => {
    const s = run(base(), receive([["ol-1", 10_000]]));
    const row = valuation(world(s.stock), "2026-12-31")
      .find((r) => r.item.id === "item-s12")!;
    expect(row.qty).toBe(SEED_QTY + 10);
    expect(row.value).toBe(SEED_VALUE + 90_000);
    expect(totalValue(valuation(world(s.stock), "2026-12-31")))
      .toBeGreaterThan(SEED_VALUE);
  });

  it("taking the receipt back voids the movement", () => {
    const s1 = run(base(), receive([["ol-1", 10_000]]));
    const s2 = run(s1, { type: "pur-gr-undo", id: "grn-1", by: "emp-028" });
    expect(s2.purchase.receipts).toHaveLength(0);
    const w = world(s2.stock);
    expect(w.moves.filter((m) => m.kind === "void" &&
      !m.id.startsWith("mov-s"))).toHaveLength(1);
    const row = valuation(w, "2026-12-31")
      .find((r) => r.item.id === "item-s12")!;
    expect(row).toMatchObject({ qty: SEED_QTY, value: SEED_VALUE });
    expect(attention(s2)).toEqual({ unmoved: [], orphans: [] });
    // Receiving again moves stock again (the old move stays voided).
    const s3 = run(s2, receive([["ol-1", 10_000]]));
    expect(valuation(world(s3.stock), "2026-12-31")
      .find((r) => r.item.id === "item-s12")!.qty)
      .toBe(SEED_QTY + 10);
  });

  it("refuses the receipt whole when stock refuses the move", () => {
    const frac = run(base(), receive([["ol-1", 2_500]]));
    expect(frac.purchase.receipts).toHaveLength(0);
    const late = run(base(), receive([["ol-1", 1_000]],
      { date: "2026-09-01" }));
    expect(late.purchase.receipts).toHaveLength(0);
    const noSeat = run({ ...base(), role: "manager" } as DemoState,
      receive([["ol-1", 1_000]]));
    expect(noSeat.stock.moves).toHaveLength(0);
  });

  it("refuses the take-back when the stock cannot be reversed", () => {
    const s1 = run(base(), receive([["ol-1", 10_000]]));
    const s2 = run(s1, out(20));
    const s3 = run(s2, { type: "pur-gr-undo", id: "grn-1", by: "emp-028" });
    expect(s3.purchase.receipts).toHaveLength(1);
    expect(world(s3.stock).moves.filter((m) => m.kind === "void" &&
      !m.id.startsWith("mov-s"))).toHaveLength(0);
  });

  it("a low item raises one requisition, once, with the marker", () => {
    const s1 = run(base(), receive([["ol-1", 10_000]]));
    const s2 = run(s1, out(17));
    const reqs = s2.purchase.requisitions;
    expect(reqs).toHaveLength(1);
    expect(reqs[0]).toMatchObject({ state: "draft",
      note: markerOf("MRK-WB") });
    expect(reqs[0]!.lines[0]).toMatchObject({ itemId: "item-s12",
      qtyMilli: 17_000 });
    const s3 = run(s2, out(1, "2026-11-27"));
    expect(s3.purchase.requisitions).toHaveLength(1);
    const dec = { ...s3, purchase: { ...s3.purchase, requisitions:
      s3.purchase.requisitions.map((r) => ({ ...r, state: "declined" as
        const })) } };
    expect(run(dec, out(1, "2026-11-28")).purchase.requisitions)
      .toHaveLength(2);
  });

  it("an item above its level raises nothing", () => {
    expect(run(base(), out(1)).purchase.requisitions).toHaveLength(0);
  });

  it("postings balance (books plus purchase)", () => {
    const s = run(base(), receive([["ol-1", 10_000]]));
    const list = [...booksPostings(s, "S")];
    let n = 0n;
    for (const j of list) for (const l of j.lines) n += l.debit - l.credit;
    expect(n).toBe(0n);
    expect(postingsBalance(purchasePostings(s, "S"))).toBe(0n);
    expect(purchasePostings(s, "S")[0]!.lines[0]!.account)
      .toBe("1320");
  });

  // FINDING: stock's own journal for the stk-in (Dr 1320 / Cr 2020) and
  // purchase's goods-received journal (Dr 1320 / Cr 2020) both post, so
  // inventory would be debited twice; ledger/books.ts drops the
  // purchase half of stock-routed lines (withoutStockHalf).
  it("inventory is debited once per receipt", () => {
    const s = run(base(), receive([["ol-1", 10_000]]));
    const dr = booksPostings(s, "S").flatMap((j) => j.lines)
      .filter((l) => l.account === "1320")
      .reduce((a, l) => a + l.debit, 0n);
    expect(dr).toBe(90_000n);
  });
});

describe("purchase to stock, stock off", () => {
  it("receipt only: no movement, no requisition, own account", () => {
    adapter.uninstall();
    expect(stockPort().on).toBe(false);
    const s = run(base(), receive([["ol-1", 10_000]]));
    expect(s.purchase.receipts).toHaveLength(1);
    expect(s.stock.moves).toHaveLength(0);
    expect(stockIntents(s)).toEqual([]);
    const j = purchasePostings(s, "S");
    expect(j[0]!.lines[0]!.account).toBe("6110");
    const low = run(s, out(21));
    expect(low.purchase.requisitions).toHaveLength(0);
    provideStock(null);
  });
});
