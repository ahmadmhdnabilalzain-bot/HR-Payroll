import { resolveSector } from "@payroll/tenant";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enabled } from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";
import { postingsBalance, purchasePostings } from
  "../../src/purchase/postings";
import {
  NO_STOCK,
  payablesPort,
  provideStock,
  REAL_PAYABLES,
  stockPort,
  stockPortWith,
  type StockPort,
} from "../../src/purchase/ports";
import { autoClosed } from "../../src/purchase/receipt-derive";
import { payOf } from "../../src/purchase/reduce-gr";
import { stockIntents, stockIntentsWith } from
  "../../src/purchase/stock-intents";
import {
  act, bill, handoff, line, order, receive, start,
} from "./purchase-gr.fixture";

/**
 * Contract rule 3: every port with the other module on and off.
 * Payables: on, a matched bill becomes a draft bill there; off, the
 * order closes at receipt and nothing is billed. Stock: on, item lines
 * yield movement intents and accrue to the stock account; off, receipt
 * only and the line's own expense account.
 */
const mod = (on: boolean) => ({ enabled: on, flags: {}, settings: {} });
const tenant = (m: Record<string, boolean>) => setTenantConfig(
  resolveSector("bank", { modules: Object.fromEntries(Object.entries(m)
    .map(([k, v]) => [k, mod(v)])) }));

const FAKE: StockPort = { on: true, account: "1310",
  hasItem: (id) => id === "itm-1" };

afterEach(() => {
  setTenantConfig(null);
  provideStock(null);
  vi.restoreAllMocks();
});

describe("payables port, Payables on", () => {
  it("hands a matched bill to Payables and records its id", () => {
    tenant({ payables: true });
    expect(payablesPort()).toBe(REAL_PAYABLES);
    const s = act(start(), receive([["ol-1", 10_000]]),
      bill([["ol-1", 10_000, 350_000]]));
    const n = s.payables.next.bill;
    const t = act(s, handoff("pi-1"));
    expect(t.purchase.invoices[0]!.billId).toBe(`bill-${n}`);
    const b = t.payables.bills.at(-1)!;
    expect(b.id).toBe(`bill-${n}`);
    expect(b.lines).toEqual([{ id: `bill-${n}-l1`,
      description: "Line ol-1", net: 3_500_000, vat: 175_000,
      account: "6110", taxCode: "SR" }]);
    // Open until billed: received in full is not closed yet.
    const o = s.purchase.orders[0]!;
    expect(autoClosed(s.purchase, o, payOf(s))).toBe(false);
  });
});

describe("payables port, Payables off", () => {
  it("never calls saveBill, closes the order at receipt, no bills", () => {
    tenant({ payables: false });
    expect(enabled("payables")).toBe(false);
    expect(payablesPort().available).toBe(false);
    const spy = vi.spyOn(REAL_PAYABLES, "saveBill");
    const o = order({ lines: [line("ol-1")] });
    const s = act(start([o]), receive([["ol-1", 10_000]]));
    expect(s.purchase.receipts).toHaveLength(1);
    expect(payOf(s)).toBeNull();
    expect(autoClosed(s.purchase, o, payOf(s))).toBe(true);
    // No bill can be entered or handed over; nothing else is received.
    expect(act(s, bill([["ol-1", 10_000, 350_000]]))).toBe(s);
    expect(act(s, handoff("pi-1"))).toBe(s);
    expect(act(s, receive([["ol-1", 100]]))).toBe(s);
    expect(spy).not.toHaveBeenCalled();
    expect(s.payables.bills).toEqual(start().payables.bills);
  });
});

describe("stock port, stock on", () => {
  it("the tenant switch and a provider turn it on", () => {
    tenant({ stock: true });
    expect(enabled("stock")).toBe(true);
    expect(stockPort()).toBe(NO_STOCK);
    provideStock(FAKE);
    expect(stockPort()).toBe(FAKE);
  });

  it("item lines yield intents; the accrual goes to the stock account",
    () => {
      tenant({ stock: true });
      provideStock(FAKE);
      const s = act(start(), receive([["ol-1", 2_000], ["ol-2", 500]]));
      expect(stockIntents(s)).toEqual([{ id: "gr:grn-1:ol-2",
        itemId: "itm-1", qtyMilli: 500, date: "2026-11-25",
        orderNumber: "PO-0003", receiptNumber: "GRN-0001" }]);
      const j = purchasePostings(s, "S");
      expect(j).toHaveLength(1);
      expect(j[0]!.lines.map((l) => l.account)).toEqual(["6110", "1310",
        "2020"]);
      expect(postingsBalance(j)).toBe(0n);
      // Undo the receipt: its intents go with it.
      const u = act(s, { type: "pur-gr-undo", id: "grn-1",
        by: s.purchase.receipts[0]!.by });
      expect(stockIntents(u)).toEqual([]);
    });

  it("an unknown item moves nothing and keeps its expense account", () => {
    tenant({ stock: true });
    provideStock({ ...FAKE, hasItem: () => false });
    const s = act(start(), receive([["ol-2", 500]]));
    expect(stockIntents(s)).toEqual([]);
    expect(purchasePostings(s, "S")[0]!.lines[0]!.account).toBe("6110");
  });
});

describe("stock port, stock off", () => {
  it("no intents and the expense account, provider or not", () => {
    tenant({ stock: false });
    provideStock(FAKE);
    expect(stockPort()).toBe(NO_STOCK);
    const s = act(start(), receive([["ol-2", 500]]));
    expect(stockIntents(s)).toEqual([]);
    expect(purchasePostings(s, "S")[0]!.lines[0]!.account).toBe("6110");
    expect(stockPortWith(FAKE, false)).toBe(NO_STOCK);
    expect(stockPortWith(null, true)).toBe(NO_STOCK);
    expect(stockIntentsWith(s, stockPortWith(FAKE, true))).toHaveLength(1);
  });
});
