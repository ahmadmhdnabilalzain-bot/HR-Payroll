import { purchaseNet, signOffRoute } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { booksPostings } from "../../src/ledger/books";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { SEED_BILLS, SEED_SUPPLIERS } from "../../src/payables/seed";
import { world } from "../../src/payables/world";
import { matchOf, orderAmounts, rollAll, rollOf } from
  "../../src/purchase/derive";
import {
  DEFAULT_ROUTES, PURCHASE_EMPTY, PURCHASE_INITIAL, type PurchaseState,
} from "../../src/purchase/model";
import { comparisonOf, rfqOrdered } from "../../src/purchase/rfq-reduce";
import { postingsBalance, purchasePostings } from
  "../../src/purchase/postings";
import { SEED_RFQS } from "../../src/purchase/seed-rfq";
import {
  SEED_INVOICES, SEED_NEXT, SEED_ORDERS, SEED_RECEIPTS, SEED_REQS, SEEDED,
} from "../../src/purchase/seed";
import { reducePurchase, type PurchaseAction } from
  "../../src/purchase/state";
import { setBill } from "./purchase-gr.fixture";

const src = buildDemoSource();
const d = src.at({});
const P = PURCHASE_INITIAL;
const pay = world(INITIAL.payables);
const AS_OF = d.payCalendar().asOf;
const BUYER = "emp-028";

const ord = (id: string) => P.orders.find((o) => o.id === id)!;
const inv = (id: string) => P.invoices.find((i) => i.id === id)!;
const hr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: BUYER, seatGrants: [], readOnly: false });
const act = (s: DemoState, ...as: PurchaseAction[]): DemoState =>
  as.reduce((x, a) => reducePurchase(x, a), s);

describe("the purchase seed", () => {
  it("is the start state, plain data that round-trips as JSON", () => {
    expect(INITIAL.purchase).toBe(P);
    expect(JSON.parse(JSON.stringify(P))).toEqual(P);
    expect(P.rfqs).toEqual([...SEED_RFQS]);
    expect(P.settings).toEqual(PURCHASE_EMPTY.settings);
    expect(P.next).toEqual({ req: 3, rfq: 3, order: 4, receipt: 3,
      invoice: 4, line: 10 });
    expect(P.next).toEqual(SEED_NEXT);
  });

  it("has unique ids and numbers, and counters after them", () => {
    const rows = [...P.requisitions, ...P.rfqs, ...P.orders, ...P.receipts,
      ...P.invoices];
    const ids = rows.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...SEEDED].sort()).toEqual([...ids].sort());
    expect(ids.every((x) => /-s\d+$/.test(x))).toBe(true);
    const lines = [...P.requisitions.flatMap((r) => r.lines),
      ...P.rfqs.flatMap((r) => r.lines),
      ...P.orders.flatMap((o) => o.lines)].map((l) => l.id);
    expect([...lines].sort()).toEqual(["ln-s1", "ln-s2", "ln-s3", "ln-s4",
      "ln-s5", "ln-s6", "ln-s7", "ln-s8", "ln-s9"]);
    const nums = rows.map((x) => x.number);
    expect(new Set(nums).size).toBe(nums.length);
    const top = (xs: { number: string }[]) =>
      Math.max(...xs.map((x) => Number(x.number.slice(-4))));
    expect(top(P.requisitions)).toBe(P.next.req - 1);
    expect(top(P.rfqs)).toBe(P.next.rfq - 1);
    expect(top(P.orders)).toBe(P.next.order - 1);
    expect(top(P.receipts)).toBe(P.next.receipt - 1);
    expect(top(P.invoices)).toBe(P.next.invoice - 1);
    expect(lines.length).toBe(P.next.line - 1);
  });

  it("refers only to real rows, suppliers, centres and people", () => {
    const sup = new Set(SEED_SUPPLIERS.map((x) => x.id));
    const centres = new Set(d.team.costCentres().map((c) => c.code));
    const ps = d.people.personas();
    for (const o of P.orders) {
      expect(sup.has(o.supplierId)).toBe(true);
      expect(centres.has(o.costCentre)).toBe(true);
      if (o.reqId !== null) {
        expect(P.requisitions.some((r) => r.id === o.reqId)).toBe(true);
      }
    }
    for (const r of P.requisitions) expect(centres.has(r.costCentre))
      .toBe(true);
    for (const x of [...P.receipts, ...P.invoices]) {
      const o = ord(x.orderId);
      for (const l of x.lines) {
        expect(o.lines.some((ol) => ol.id === l.orderLineId)).toBe(true);
      }
    }
    // Makers are the purchasing officer (HR); signers the department
    // head (a manager) and the General manager.
    expect(ps.hrId).toBe(BUYER);
    for (const x of [...P.requisitions, ...P.orders]) {
      expect(x.by).toBe(ps.hrId);
      for (const g of x.signs) {
        expect(g.by).toBe(g.role === "gm" ? ps.gmId : ps.managerId);
        expect(g.by).not.toBe(x.by);
      }
    }
    for (const id of [ps.hrId, ps.gmId, ps.managerId]) {
      expect(d.people.person(id)).not.toBeNull();
    }
  });

  it("every route is the engine's route for the amount", () => {
    for (const r of SEED_REQS) {
      const est = r.lines.reduce((a, l) => a + purchaseNet(l.qtyMilli,
        l.estUnitFils), 0);
      expect(r.route).toEqual(signOffRoute(est, r.costCentre,
        DEFAULT_ROUTES));
    }
    for (const o of SEED_ORDERS) {
      expect(o.route).toEqual(signOffRoute(orderAmounts(o).net,
        o.costCentre, DEFAULT_ROUTES));
    }
    expect(P.requisitions.map((r) => [r.number, r.state, r.route.length,
      r.signs.length])).toEqual([["REQ-0001", "signed-off", 1, 1],
      ["REQ-0002", "waiting", 1, 0]]);
    expect(P.orders.map((o) => [o.number, o.state, o.route.length,
      o.signs.length])).toEqual([["PO-0001", "sent", 2, 2],
      ["PO-0002", "sent", 1, 1], ["PO-0003", "waiting", 1, 0]]);
  });

  it("PO A agrees with Payables' seeded bill CL-88107", () => {
    const b = SEED_BILLS.find((x) => x.id === "bill-s4")!;
    const i = inv("pi-s1");
    const a = orderAmounts(ord("po-s1"));
    expect(i.billId).toBe(b.id);
    expect(i.supplierRef).toBe(b.number);
    expect([i.issueDate, i.dueDate]).toEqual([b.issueDate, b.dueDate]);
    expect(ord("po-s1").supplierId).toBe(b.supplierId);
    expect([Number(a.net), Number(a.vat)]).toEqual([b.lines[0]!.net,
      b.lines[0]!.vat]);
    expect([Number(a.net), Number(a.vat)]).toEqual([1_200_000, 60_000]);
    expect(pay.bills.find((x) => x.id === "bill-s4")!.state)
      .toBe("booked");
  });

  it("RFQ-0001 awarded the cheapest quote, which PO-0002 stands on", () => {
    const r = P.rfqs.find((x) => x.id === "rfq-s1")!;
    const cmp = comparisonOf(r, AS_OF);
    expect(r.state).toBe("awarded");
    expect(r.quotes.map((q) => q.supplierId)).toEqual(r.supplierIds);
    expect(cmp.recommendedId).toBe(r.awardedTo);
    const o = ord("po-s2");
    expect([o.rfqId, o.supplierId, o.reqId]).toEqual(["rfq-s1",
      r.awardedTo, r.reqId]);
    const q = r.quotes.find((x) => x.supplierId === r.awardedTo)!;
    expect(q.prices[r.lines[0]!.id]).toBe(o.lines[0]!.unitFils);
    expect(rfqOrdered(P, r.id)).toBe(true);
    expect(P.rfqs.find((x) => x.id === "rfq-s2")!.state).toBe("open");
    expect(rfqOrdered(P, "rfq-s2")).toBe(false);
  });

  it("rolls up received, billed, accrued and open as expected", () => {
    for (const w of [pay, null]) {
      const a = rollOf(P, ord("po-s1"), w);
      expect([a.receiving, a.billing, a.receivedNet, a.billedNet,
        a.accrued, a.openNet, a.live]).toEqual(["received", "billed",
        1_200_000, 1_200_000, 0, 0, true]);
      const b = rollOf(P, ord("po-s2"), w);
      expect(b.received).toEqual({ "ln-s5": 6_000 });
      expect(b.billed).toEqual({});
      expect([b.receiving, b.billing, b.receivedNet, b.billedNet,
        b.accrued, b.openNet, b.live]).toEqual(["partly-received",
        "not-billed", 204_000, 0, 204_000, 340_000, true]);
      const c = rollOf(P, ord("po-s3"), w);
      expect([c.receiving, c.billing, c.receivedNet, c.accrued, c.openNet,
        c.live]).toEqual(["not-received", "not-billed", 0, 0, 489_500,
        false]);
      const live = rollAll(P, w).filter((x) => x.roll.live);
      expect(live.reduce((n, x) => n + x.roll.openNet, 0)).toBe(340_000);
      expect(live.reduce((n, x) => n + x.roll.accrued, 0)).toBe(204_000);
    }
    // The two entered bills on PO B cover the 6 received exactly.
    const billedB = P.invoices.filter((i) => i.orderId === "po-s2")
      .reduce((n, i) => n + i.lines[0]!.qtyMilli, 0);
    expect(billedB).toBe(6_000);
  });

  it("matches PI-0002, flags PI-0003's price, PI-0001 is handed off", () => {
    const one = matchOf(P, inv("pi-s1"), pay);
    expect([inv("pi-s1").state, one.status, one.netBilled])
      .toEqual(["handed-off", "matched", 1_200_000]);
    const two = matchOf(P, inv("pi-s2"), pay);
    expect([inv("pi-s2").state, two.status, two.netBilled])
      .toEqual(["entered", "matched", 136_000]);
    const three = matchOf(P, inv("pi-s3"), pay);
    expect(inv("pi-s3").state).toBe("entered");
    expect(three.status).toBe("mismatch");
    expect(three.lines[0]!.flags).toEqual(["price-up"]);
    expect([three.lines[0]!.priceVarianceFils, three.netVarianceFils,
      three.netBilled, three.netAtOrder]).toEqual([2_000, 4_000, 72_000,
      68_000]);
  });

  it("the handed-off bill's due date and the demo clock", () => {
    // The demo clock is 27 Oct 2026: CL-88107 (due 12 Nov) is owed but
    // not yet past due; Payables' TT-2026-221 (due 15 Oct) is overdue.
    expect(AS_OF).toBe("2026-10-27");
    expect(inv("pi-s1").dueDate > AS_OF).toBe(true);
    expect(pay.bills.filter((b) => b.state === "booked" &&
      b.dueDate < AS_OF).map((b) => [b.id, b.number, b.dueDate]))
      .toEqual([["bill-s3", "TT-2026-221", "2026-10-15"]]);
  });
});

describe("the seed posts nothing", () => {
  it("purchasePostings of the start state is empty", () => {
    expect(purchasePostings(INITIAL, "S")).toEqual([]);
    expect(purchasePostings(INITIAL, "B")).toEqual([]);
    expect(booksPostings(INITIAL, "S")).toEqual(booksPostings({ ...INITIAL,
      purchase: PURCHASE_EMPTY }, "S"));
  });

  it("the ledger is the same as with an empty purchase slice", () => {
    const x = buildExtrasSource();
    const pv = buildPayView();
    const ledgerOf = (s: DemoState) =>
      buildLedger(sourcesOf(src.at(s.ibans), s, x, pv));
    expect(ledgerOf(INITIAL)).toEqual(ledgerOf({ ...INITIAL,
      purchase: PURCHASE_EMPTY }));
  });

  it("a new receipt after the seed posts a balanced journal once", () => {
    const s = act(hr(), { type: "pur-gr-receive", orderId: "po-s2",
      date: AS_OF, lines: [{ orderLineId: "ln-s5", qtyMilli: 4_000 }],
      deliveryNote: "GP-DN-2307", note: "", by: BUYER, on: AS_OF });
    expect(s.purchase.receipts.at(-1)!.number).toBe("GRN-0003");
    const js = purchasePostings(s, "S");
    expect(js).toEqual([{ id: "auto:purchase:grn:grn-3", date: AS_OF,
      by: BUYER, ruleId: "purchase-grni",
      detail: "GRN-0003 (PO-0002): goods received not billed",
      lines: [{ account: "6110", debit: 136_000n, credit: 0n },
        { account: "2020", debit: 0n, credit: 136_000n }] }]);
    expect(postingsBalance(js)).toBe(0n);
    expect(purchasePostings(s, "S")).toEqual(js);
    expect(rollOf(s.purchase, ord("po-s2"), pay).receiving)
      .toBe("received");
  });

  it("a seeded bill handed off and booked later clears nothing", () => {
    const s = act(hr(), { type: "pur-inv-handoff", id: "pi-s2",
      exceptionReason: "", by: BUYER, on: AS_OF });
    const i = s.purchase.invoices.find((x) => x.id === "pi-s2")!;
    expect(i.state).toBe("handed-off");
    const booked = setBill(s, i.billId!, "booked", AS_OF);
    expect(purchasePostings(booked, "S")).toEqual([]);
  });

  it("a new bill for seeded goods clears nothing; for new goods, once",
    () => {
      const recv = (q: number): PurchaseAction => ({ type: "pur-gr-receive",
        orderId: "po-s2", date: AS_OF, lines: [{ orderLineId: "ln-s5",
          qtyMilli: q }], deliveryNote: "", note: "", by: BUYER, on: AS_OF });
      const save = (ref: string, q: number): PurchaseAction => ({
        type: "pur-inv-save", id: "", orderId: "po-s2", supplierRef: ref,
        issueDate: AS_OF, dueDate: "2026-11-26", lines: [{
          orderLineId: "ln-s5", qtyMilli: q, unitFils: 34_000 }], by: BUYER,
        on: AS_OF });
      const hand = (id: string): PurchaseAction => ({
        type: "pur-inv-handoff", id, exceptionReason: "", by: BUYER,
        on: AS_OF });
      // Seeded goods only: the seeded receipt accrued nothing, so the
      // booked bill clears nothing (Payables carries the expense).
      const old = act(hr(), save("GP-2026-0449", 4_000), hand("pi-4"));
      const oldId = old.purchase.invoices.find((x) => x.id === "pi-4")!
        .billId!;
      expect(purchasePostings(setBill(old, oldId, "booked", AS_OF), "S"))
        .toEqual([]);
      const s = act(hr(), recv(4_000), save("GP-2026-0450", 4_000),
        hand("pi-4"));
      const id = s.purchase.invoices.find((x) => x.id === "pi-4")!.billId!;
      const js = purchasePostings(setBill(s, id, "booked", AS_OF), "S");
      // The new bill clears the new receipt's 4 units: 2020 nets to 0.
      expect(js.map((j) => j.id)).toEqual(["auto:purchase:grn:grn-3",
        "auto:purchase:clear:pi-4"]);
      expect(postingsBalance(js)).toBe(0n);
      const in2020 = js.flatMap((j) => j.lines).filter((l) =>
        l.account === "2020").reduce((n, l) => n + l.credit - l.debit, 0n);
      expect(in2020).toBe(0n);
    });

  it("seeded rows stay seeded: no state change in the seed's ids", () => {
    const p: PurchaseState = INITIAL.purchase;
    expect(p.receipts).toEqual([...SEED_RECEIPTS]);
    expect(p.invoices).toEqual([...SEED_INVOICES]);
  });
});
