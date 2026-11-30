import { afterEach, describe, expect, it } from "vitest";
import { INITIAL } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import {
  convertQuote,
  salesPort,
  setSalesPort,
  setStockPort,
  stockAdvice,
  stockPort,
  type SalesPort,
  type StockPort,
} from "../../src/crm/ports";
import { world } from "../../src/crm/world";
import { HR, ME, go, host, walk } from "../helpers/crm-walk";
import type { CrmHost } from "../../src/crm/state";

const TODAY = "2026-10-27";
afterEach(() => { setSalesPort(null); setStockPort(null); });

interface Call { fn: string; arg: unknown }
/** A fake sales module: it records what CRM asked of it. */
function fakeSales(on = true): { port: SalesPort; calls: Call[] } {
  const calls: Call[] = [];
  const port: SalesPort = { available: () => on,
    createCustomer: (c) => { calls.push({ fn: "createCustomer", arg: c });
      return { customerId: "sales-cus-9" }; },
    createInvoiceDraft: (q) => { calls.push({ fn: "createInvoiceDraft",
      arg: q }); return { invoiceId: "sales-inv-9" }; } };
  return { port, calls };
}

const start = (): CrmHost => go(host(HR), { type: "crm-template-set",
  id: "trading", by: ME, on: TODAY });

describe("SalesPort: the other module is ON", () => {
  it("makes the customer and the draft there, CRM keeps ids", () => {
    const { port, calls } = fakeSales();
    setSalesPort(port);
    expect(salesPort()).toBe(port);
    const r = walk(start());
    expect(calls.map((c) => c.fn)).toEqual(["createCustomer",
      "createInvoiceDraft"]);
    const q = r.s.crm.quotes.find((x) => x.id === r.quoteId)!;
    expect(q).toMatchObject({ state: "converted",
      customerId: "sales-cus-9", invoiceDraftId: "sales-inv-9" });
    expect(r.s.crm.customers).toEqual([]);
    expect(r.s.crm.invoiceDrafts).toEqual([]);
    const inv = calls[1]!.arg as { customerId: string; quoteId: string;
      total: number; vatPercent: number };
    expect(inv).toMatchObject({ customerId: "sales-cus-9",
      quoteId: r.quoteId, vatPercent: 5 });
    expect(inv.total).toBeGreaterThan(0);
    // The company now points at the customer master.
    expect(world(r.s.crm).companies.find((c) =>
      c.id === r.s.crm.leads.at(-1)!.companyId)!.customerId)
      .toBe("sales-cus-9");
  });

  it("asks only for a DRAFT: the port has no way to issue", () => {
    const { port } = fakeSales();
    expect(Object.keys(port).sort()).toEqual(["available",
      "createCustomer", "createInvoiceDraft"]);
  });

  it("does not make a customer twice for a known one", () => {
    const { port, calls } = fakeSales();
    const out = convertQuote({ quoteId: "q", ref: "Q-1", companyId: "c",
      knownCustomerId: "cus-known", name: "N", trn: "", lines: [],
      vatPercent: 5, total: 10, ids: { customer: "x", draft: "y" },
      by: ME, on: TODAY }, port);
    expect(calls.map((c) => c.fn)).toEqual(["createInvoiceDraft"]);
    expect(out).toMatchObject({ customerId: "cus-known",
      invoiceDraftId: "sales-inv-9", via: "sales" });
  });

  it("stock advice comes from the stock module when it is on", () => {
    const seen: string[] = [];
    const port: StockPort = { check: (l) => { seen.push(l.offerType);
      return { available: 2 }; } };
    setStockPort(port);
    expect(stockPort()).toBe(port);
    const line = { offerType: "steel", description: "Bars",
      qtyMilli: 5000 };
    expect(stockAdvice([line], stockPort())).toEqual([{ available: 2,
      short: true }]);
    expect(stockAdvice([{ ...line, qtyMilli: 1000 }], port))
      .toEqual([{ available: 2, short: false }]);
    expect(seen).toEqual(["steel", "steel"]);
    // Only advice: the port has one method and it reserves nothing.
    expect(Object.keys(port)).toEqual(["check"]);
  });
});

describe("SalesPort: the other module is OFF (the fallback)", () => {
  it("is off by default", () => {
    expect(salesPort()).toBeNull();
    expect(stockPort()).toBeNull();
  });

  it.each([["no port", null], ["a port that says unavailable", "off"]])(
    "keeps the customer and the draft in CRM with %s", (_n, kind) => {
      const { port, calls } = fakeSales(false);
      setSalesPort(kind === null ? null : port);
      const r = walk(start());
      expect(calls).toEqual([]);
      expect(r.s.crm.customers).toHaveLength(1);
      expect(r.s.crm.invoiceDrafts).toHaveLength(1);
      const q = r.s.crm.quotes.find((x) => x.id === r.quoteId)!;
      expect(q).toMatchObject({ state: "converted",
        customerId: r.s.crm.customers[0]!.id,
        invoiceDraftId: r.s.crm.invoiceDrafts[0]!.id });
      expect(r.s.crm.invoiceDrafts[0]).toMatchObject({ quoteId: r.quoteId,
        customerId: r.s.crm.customers[0]!.id });
    });

  it("the pure convert says which way it went", () => {
    const i = { quoteId: "q", ref: "Q-1", companyId: null,
      knownCustomerId: null, name: "N", trn: "", lines: [], vatPercent: 5,
      total: 10, ids: { customer: "cust-1", draft: "draft-1" }, by: ME,
      on: TODAY };
    expect(convertQuote(i, null)).toMatchObject({ via: "fallback",
      customerId: "cust-1", invoiceDraftId: "draft-1" });
  });

  it("stock check returns nothing and nothing is reserved", () => {
    const line = { offerType: "steel", description: "Bars",
      qtyMilli: 5000 };
    const before = JSON.stringify(start().crm);
    expect(stockAdvice([line, line], null)).toEqual([null, null]);
    expect(stockAdvice([line], { check: () => null })).toEqual([null]);
    expect(JSON.stringify(start().crm)).toBe(before);
    // A whole sale with stock off changes nothing outside CRM.
    expect(walk(start()).s.crm.quotes.at(-1)!.state).toBe("converted");
  });
});

describe("CRM posts nothing", () => {
  const OTHERS = ["ledger", "payables", "payrun", "pay"];
  const keysOf = (id: string): string[] => registry().modules
    .find((m) => m.id === id)!.slices!().flatMap((s) =>
      Object.keys(s.initial));

  it("leaves the ledger, pay run and payables slices untouched", () => {
    const base = { ...INITIAL, role: "hr", seatGrants: [],
      readOnly: false } as unknown as CrmHost & Record<string, unknown>;
    for (const m of OTHERS) {
      expect(keysOf(m).length).toBeGreaterThan(0);
    }
    for (const sales of [null, fakeSales().port]) {
      setSalesPort(sales);
      const r = walk(go(base, { type: "crm-template-set", id: "trading",
        by: ME, on: TODAY }));
      const end = r.s as unknown as Record<string, unknown>;
      for (const m of OTHERS) {
        for (const k of keysOf(m)) expect(end[k]).toBe(base[k]);
      }
      // Every key but crm (and the walk's own seat) is the very same
      // object it began as.
      const seat = ["crm", "role", "seatGrants", "readOnly"];
      for (const k of Object.keys(base)) {
        if (!seat.includes(k)) expect(end[k]).toBe(base[k]);
      }
    }
  });

  it("the invoice draft is a draft: no number, no issue, no lines", () => {
    const r = walk(start());
    const d = r.s.crm.invoiceDrafts[0]!;
    expect(Object.keys(d).sort()).toEqual(["by", "customerId", "id", "on",
      "quoteId", "ref", "total"]);
  });
});
