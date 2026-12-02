// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { booksPostings } from "../../src/ledger/books";
import type { SalesAction } from "../../src/sales/state";
import { world as salesWorld } from "../../src/sales/world";
import { totalValue, valuation, positionOf, world as stockWorld }
  from "../../src/stock/world";
import { adapter, cannotIssueStock, freeStock }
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

beforeEach(() => adapter.install());
afterEach(() => { adapter.uninstall(); adapter.install(); });

describe("ON: sign-off issues stock", () => {
  it("issues once at average cost; undo restores", () => {
    const before = value(INITIAL);
    let s = invoice(INITIAL, 1, "MRK-WB markers", 4);
    const inv = salesWorld(s.sales).invoices.find((i) => i.id === "inv-1")!;
    const outs = s.stock.moves.filter((m) => m.kind === "out");
    expect(outs).toHaveLength(1);
    expect(outs[0]).toMatchObject({ qty: 4, ref: inv.number,
      reason: "sale", value: 6_400 });
    expect(before - value(s)).toBe(6_400);
    expect(onHand(s)).toBe(10);
    // a repeat of the same sign-off step is refused by sales: still one
    s = run(s, "gm", { type: "sal-inv-decide", id: "inv-1", verdict:
      "sign-off", by: gm, on: DAY, reason: "" });
    expect(s.stock.moves.filter((m) => m.kind === "out")).toHaveLength(1);
    s = run(s, "gm", { type: "sal-inv-undo", id: "inv-1", by: gm });
    expect(value(s)).toBe(before);
    expect(onHand(s)).toBe(14);
    expect(s.stock.moves.filter((m) => m.kind === "void")).toHaveLength(1);
  });
  it("a credit note takes the stock back only once it is signed off", () => {
    const before = value(INITIAL);
    let s = invoice(INITIAL, 1, "MRK-WB", 3);
    s = run(s, "hr", { type: "sal-inv-void", id: "inv-1", reason: "Wrong",
      date: DAY, by: hr, on: DAY });
    expect(before - value(s)).toBe(4_800);
    s = run(s, "gm", { type: "sal-cn-decide", id: "inv-1", verdict:
      "sign-off", reason: "", by: gm, on: DAY });
    expect(value(s)).toBe(before);
    expect(cannotIssueStock(s)).toEqual([]);
  });
  it("taking back a waiting credit note leaves the stock out", () => {
    const before = value(INITIAL);
    let s = invoice(INITIAL, 1, "MRK-WB", 3);
    s = run(s, "hr", { type: "sal-inv-void", id: "inv-1", reason: "Wrong",
      date: DAY, by: hr, on: DAY });
    s = run(s, "hr", { type: "sal-void-undo", id: "inv-1", by: hr });
    expect(before - value(s)).toBe(4_800);
    expect(cannotIssueStock(s)).toEqual([]);
  });
  it("refuses negative stock: invoice stands, listed, no throw", () => {
    const s = invoice(INITIAL, 1, "MRK-WB", 15);
    const inv = salesWorld(s.sales).invoices.find((i) => i.id === "inv-1")!;
    expect(inv.state).toBe("issued");
    expect(s.stock.moves).toEqual([]);
    expect(cannotIssueStock(s)).toEqual([{ invoiceId: "inv-1",
      number: inv.number, itemId: PAP, code: "MRK-WB", qty: 15 }]);
  });
  it("leaves non-stock lines alone", () => {
    const s = invoice(INITIAL, 1, "Consulting work", 2);
    expect(s.stock.moves).toEqual([]);
    expect(cannotIssueStock(s)).toEqual([]);
  });
});

describe("ON: postings", () => {
  it("are separate, balanced, with unique ids", () => {
    const s = invoice(invoice(INITIAL, 1, "MRK-WB", 4), 2, "TON-K1", 2);
    for (const mode of ["B", "S"] as const) {
      const ps = booksPostings(s, mode);
      const ids = ps.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((i) => i.startsWith("auto:sales:inv:")))
        .toHaveLength(2);
      expect(ids.filter((i) => i.startsWith("auto:stock:mov:")))
        .toHaveLength(2);
      let dr = 0n; let cr = 0n;
      for (const p of ps) for (const l of p.lines) {
        dr += l.debit; cr += l.credit;
      }
      expect(dr).toBe(cr);
      const cogs = ps.filter((p) => p.source === "stock").flatMap(
        (p) => p.lines).filter((l) => l.account === "5510");
      expect(cogs.reduce((n, l) => n + l.debit, 0n))
        .toBe(BigInt(s.stock.moves.reduce((n, m) => n + m.value, 0)));
    }
  });
});

describe("OFF: after uninstall", () => {
  it("moves no stock, leaves sales unchanged", () => {
    adapter.uninstall();
    const s = invoice(INITIAL, 1, "MRK-WB", 4);
    expect(s.stock.moves).toEqual([]);
    const inv = salesWorld(s.sales).invoices.find((i) => i.id === "inv-1")!;
    expect(inv.state).toBe("issued");
    expect(inv.number).not.toBe("");
  });
});
