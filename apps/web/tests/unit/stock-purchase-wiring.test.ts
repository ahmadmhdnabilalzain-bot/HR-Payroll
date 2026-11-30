// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { INITIAL, reduce, type Action, type DemoState } from
  "../../src/demo/state";
import { NO_PURCHASE, purchasePort } from "../../src/stock/ports";
import { adapter } from "../../src/wiring/purchase-stock.adapter";
import { markerOf } from "../../src/wiring/purchase-stock-reorder";
import { line, order, receive } from "./purchase-gr.fixture";

const base = (): DemoState => ({ ...INITIAL, role: "hr", seatGrants: [],
  readOnly: false, purchase: { ...INITIAL.purchase, orders: [order({
    lines: [line("ol-1", { qtyMilli: 10_000, unitFils: 9_000,
      itemId: "item-s1", account: "6110" }),
    line("ol-2", { qtyMilli: 2_000, itemId: null })] })] } });
const run = (s: DemoState, a: unknown): DemoState =>
  reduce(s, a as Action);
const ask = (s: DemoState) => purchasePort().requisition(s,
  [{ itemId: "item-s1", code: "S1", name: "Paper", qty: 5 }],
  "emp-028", "2026-11-30");

beforeEach(() => adapter.install());
afterEach(() => adapter.uninstall());

describe("stock sees purchase through the port", () => {
  it("is present and receives in Purchase", () => {
    expect(purchasePort().present).toBe(true);
    expect(purchasePort().receiveHref).toBe("#/purchase/receipts");
  });

  it("reports open lines, less what is received", () => {
    const s = base();
    const code = purchasePort().incoming(s)[0]?.itemCode;
    expect(purchasePort().incoming(s)).toHaveLength(1);
    expect(purchasePort().incoming(s)[0]).toMatchObject({ qty: 10,
      lineId: "ol-1", unitCost: 9_000 });
    const part = run(s, receive([["ol-1", 4_000]]));
    expect(purchasePort().incoming(part)[0]?.qty).toBe(6);
    expect(purchasePort().incoming(part)[0]?.itemCode).toBe(code);
  });

  it("raises one requisition, none while one is open", () => {
    const s = base();
    const a = ask(s) as { type: string; req: { note: string } };
    expect(a.type).toBe("pur-req-save");
    expect(a.req.note).toBe(markerOf("S1"));
    const after = run(s, a);
    expect(after.purchase.requisitions.length)
      .toBeGreaterThan(s.purchase.requisitions.length);
    expect(ask(after)).toBeNull();
  });

  it("is the fallback again after uninstall", () => {
    adapter.uninstall();
    expect(purchasePort()).toBe(NO_PURCHASE);
  });
});
