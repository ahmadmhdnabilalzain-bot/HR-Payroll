// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { stockAdvice, stockPort } from "../../src/crm/ports";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { booksPostings } from "../../src/ledger/books";
import type { SalesAction } from "../../src/sales/state";
import { world as salesWorld } from "../../src/sales/world";
import { totalValue, valuation, positionOf, world as stockWorld }
  from "../../src/stock/world";
import { adapter as crmStock } from "../../src/wiring/crm-stock.adapter";
import { adapter, freeStock, stockForLine }
  from "../../src/wiring/stock-sales.adapter";

const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const DAY = d.payCalendar().asOf;
const PAP = "item-s12";

const as = (role: Role, s: DemoState): DemoState => ({ ...s, role });
const run = (s: DemoState, role: Role, a: SalesAction | Action):
  DemoState => reduce(as(role, s), a as Action);
const value = (s: DemoState): number =>
  totalValue(valuation(stockWorld(s.stock), "9999-12-31"));
const onHand = (s: DemoState): number =>
  positionOf(stockWorld(s.stock), PAP).qty;

const save = (desc: string, qty: number, id = ""): SalesAction => ({
  type: "sal-inv-save", by: hr, on: DAY, doc: { id, customerId: "cust-s1",
    date: DAY, lines: [{ description: desc, qty, unitPrice: 20_000,
      taxCode: "SR" }] } });

/** Draft, submit and (optionally) sign off one invoice, as the app. */
function invoice(s: DemoState, n: number, desc: string, qty: number,
  sign = true): DemoState {
  const id = `inv-${n}`;
  let x = run(s, "hr", save(desc, qty));
  x = run(x, "hr", { type: "sal-inv-submit", id, by: hr, dupReason: "" });
  return sign ? run(x, "gm", { type: "sal-inv-decide", id, verdict:
    "sign-off", by: gm, on: DAY, reason: "" }) : x;
}

beforeEach(() => { adapter.install(); crmStock.install(); });
afterEach(() => { crmStock.uninstall(); adapter.uninstall(); });

describe("ON: CRM advice", () => {
  it("shows free stock for a stocked line, null for others", () => {
    const [a, b] = stockAdvice([
      { offerType: "goods", description: "MRK-WB markers", qtyMilli: 5000 },
      { offerType: "service", description: "Consulting", qtyMilli: 1000 },
    ], stockPort());
    expect(a).toEqual({ available: 14, short: false });
    expect(b).toBeNull();
  });
  it("flags a short line and follows later actions", () => {
    const s = invoice(INITIAL, 1, "MRK-WB markers", 10);
    const [a] = stockAdvice([{ offerType: "goods", description: "MRK-WB",
      qtyMilli: 55_000 }], stockPort());
    expect(a).toEqual({ available: 4, short: true });
    expect(freeStock(s, PAP)).toBe(4);
  });
  it("counts units waiting for sign-off as committed", () => {
    const s = invoice(INITIAL, 1, "MRK-WB", 7, false);
    expect(freeStock(s, PAP)).toBe(7);
    expect(onHand(s)).toBe(14);
    expect(stockForLine(s, { description: "MRK-WB", qty: 8 })?.short)
      .toBe(true);
    expect(stockForLine(s, { description: "Work", qty: 1 })).toBeNull();
  });
});

describe("OFF: after uninstall", () => {
  it("gives no advice", () => {
    crmStock.uninstall();
    expect(stockPort()).toBeNull();
    expect(stockAdvice([{ offerType: "goods", description: "MRK-WB",
      qtyMilli: 1000 }], stockPort())).toEqual([null]);
  });
});
