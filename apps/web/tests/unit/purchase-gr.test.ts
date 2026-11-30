import { afterEach, describe, expect, it } from "vitest";
import type { AuditCtx } from "../../src/kernel/define";
import { setTenantConfig } from "../../src/tenant/tenant";
import { grAudit } from "../../src/purchase/audit-gr";
import { receivedBy } from "../../src/purchase/derive";
import { autoClosed, receiveCap } from "../../src/purchase/receipt-derive";
import { qtyOf, qtyText } from "../../src/purchase/receipt-qty";
import { payOf, type GrAction } from "../../src/purchase/reduce-gr";
import { AR_GR, EN_GR } from "../../src/purchase/words-gr";
import { world } from "../../src/payables/world";
import {
  A, act, as, B, bill, handoff, line, order, receive, setBill, start,
} from "./purchase-gr.fixture";

afterEach(() => setTenantConfig(null));

describe("goods receipt", () => {
  it("records a partial receipt with a number from the counter", () => {
    const s = act(start(), receive([["ol-1", 4_000], ["ol-2", 0]]));
    const r = s.purchase.receipts;
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: "grn-1", number: "GRN-0001",
      orderId: "po-1", deliveryNote: "DN-77", by: A,
      lines: [{ orderLineId: "ol-1", qtyMilli: 4_000 }] });
    expect(s.purchase.next.receipt).toBe(2);
    const t = act(s, receive([["ol-1", 6_000]]));
    expect(t.purchase.receipts[1]!.number).toBe("GRN-0002");
    expect(receivedBy(t.purchase, "po-1")).toEqual({ "ol-1": 10_000 });
  });

  it("refuses what the rules do not allow, changing nothing", () => {
    const s = start();
    const no: GrAction[] = [
      receive([["ol-1", 0]]),
      receive([["ol-9", 1_000]]),
      receive([["ol-1", 1_000], ["ol-1", 1_000]]),
      receive([["ol-1", -1]]),
      receive([["ol-1", 1.5]]),
      receive([["ol-1", 1_000]], { date: "2026-12-01" }),
      receive([["ol-1", 1_000]], { date: "2026-10-01" }),
      receive([["ol-1", 1_000]], { date: "2026-02-30" }),
      receive([["ol-1", 1_000]], { orderId: "po-9" }),
      receive([["ol-1", 1_000]], { by: "" }),
      receive(Array.from({ length: 101 }, (_, i): [string, number] =>
        [`x${i}`, 1])),
      receive([["ol-1", 11_001]]),
    ];
    for (const a of no) expect(act(s, a)).toBe(s);
  });

  it("accepts up to the over-receipt margin and no more", () => {
    expect(receiveCap(10_000, 1000)).toBe(11_000);
    const s = start();
    expect(act(s, receive([["ol-1", 11_000]])).purchase.receipts)
      .toHaveLength(1);
    const t = act(s, receive([["ol-1", 6_000]]));
    expect(act(t, receive([["ol-1", 5_001]]))).toBe(t);
  });

  it("only on a signed-off or sent order, by the purchasing seat", () => {
    for (const state of ["draft", "waiting", "closed", "cancelled"] as const)
    {
      const s = start([order({ state })]);
      expect(act(s, receive([["ol-1", 1_000]]))).toBe(s);
    }
    const s = start([order({ state: "signed-off" })]);
    expect(act(s, receive([["ol-1", 1_000]])).purchase.receipts)
      .toHaveLength(1);
    for (const role of ["manager", "employee", "it"] as const) {
      const m = start([order()], role);
      expect(act(m, receive([["ol-1", 1_000]]))).toBe(m);
    }
    const ro = { ...start(), readOnly: true };
    expect(act(ro, receive([["ol-1", 1_000]]))).toBe(ro);
  });

  it("is taken back only by its maker while no bill counts it", () => {
    const s = act(start(), receive([["ol-1", 4_000]]));
    expect(act(s, { type: "pur-gr-undo", id: "grn-1", by: B })).toBe(s);
    expect(act(s, { type: "pur-gr-undo", id: "grn-1", by: A }).purchase
      .receipts).toEqual([]);
    const billed = act(s, bill([["ol-1", 4_000, 350_000]]),
      handoff("pi-1"));
    expect(billed.purchase.invoices[0]!.state).toBe("handed-off");
    expect(act(billed, { type: "pur-gr-undo", id: "grn-1", by: A }))
      .toBe(billed);
    // Payables declines the bill: it no longer counts, the undo is open.
    const declined = setBill(billed, "bill-1", "declined");
    expect(act(declined, { type: "pur-gr-undo", id: "grn-1", by: A })
      .purchase.receipts).toEqual([]);
    // An order closed by hand keeps its receipts.
    const closed = { ...s, purchase: { ...s.purchase, orders:
      [order({ state: "closed" })] } };
    expect(act(closed, { type: "pur-gr-undo", id: "grn-1", by: A }))
      .toBe(closed);
  });

  it("closes the order when fully received and fully billed", () => {
    const o = order({ lines: [line("ol-1")] });
    const s = act(start([o]), receive([["ol-1", 10_000]]));
    expect(autoClosed(s.purchase, o, payOf(s))).toBe(false);
    expect(autoClosed(s.purchase, o, null)).toBe(true);
    const t = act(s, bill([["ol-1", 10_000, 350_000]]), handoff("pi-1"));
    expect(autoClosed(t.purchase, o, payOf(t))).toBe(true);
    expect(act(t, receive([["ol-1", 500]]))).toBe(t);
  });

  it("reads typed quantities to thousandths", () => {
    expect(qtyOf("2.5")).toBe(2_500);
    expect(qtyOf("0.125")).toBe(125);
    expect(qtyOf("٣٫٥")).toBe(3_500);
    expect(qtyOf("")).toBe(0);
    expect(qtyOf("1.2345")).toBeNull();
    expect(qtyOf("-1")).toBeNull();
    expect(qtyText(2_500)).toBe("2.5");
    expect(qtyText(3_000)).toBe("3");
    expect(qtyText(5)).toBe("0.005");
  });
});

describe("bills to match", () => {
  const received = () => act(start(), receive([["ol-1", 10_000],
    ["ol-2", 999]]));

  it("saves an entered bill, edited and deleted only by its maker", () => {
    const s = act(received(), bill([["ol-1", 10_000, 350_000]]));
    const i = s.purchase.invoices[0]!;
    expect(i).toMatchObject({ id: "pi-1", number: "PI-0001",
      state: "entered", supplierRef: "INV-9001", billId: null });
    const e = act(s, bill([["ol-1", 5_000, 350_000]], { id: "pi-1" }));
    expect(e.purchase.invoices[0]!.lines[0]!.qtyMilli).toBe(5_000);
    expect(e.purchase.invoices).toHaveLength(1);
    expect(act(s, bill([["ol-1", 1, 1]], { id: "pi-1", by: B }))).toBe(s);
    expect(act(s, { type: "pur-inv-delete", id: "pi-1", by: B })).toBe(s);
    expect(act(s, { type: "pur-inv-delete", id: "pi-1", by: A }).purchase
      .invoices).toEqual([]);
  });

  it("refuses a bad bill", () => {
    const s = received();
    const no: GrAction[] = [
      bill([["ol-1", 1_000, 1]], { supplierRef: "  " }),
      bill([["ol-1", 1_000, 1]], { issueDate: "2026-12-02" }),
      bill([["ol-1", 1_000, 1]], { dueDate: "2026-11-01" }),
      bill([["ol-1", 1_000, -5]]),
      bill([["ol-1", 0, 5]]),
      bill([["ol-7", 1_000, 5]]),
      bill([["ol-1", 1_000, 5]], { orderId: "po-2" }),
    ];
    for (const a of no) expect(act(s, a)).toBe(s);
    const one = act(s, bill([["ol-1", 1_000, 350_000]]));
    expect(act(one, bill([["ol-1", 1_000, 350_000]], {
      supplierRef: "inv-9001" }))).toBe(one);
    const mgr = as(s, "manager");
    expect(act(mgr, bill([["ol-1", 1_000, 1]]))).toBe(mgr);
  });

  it("hands a matched bill to Payables as a draft bill", () => {
    const s = act(received(), bill([["ol-1", 10_000, 350_000],
      ["ol-2", 999, 1]]));
    const n = s.payables.next.bill;
    const t = act(s, handoff("pi-1"));
    const i = t.purchase.invoices[0]!;
    expect(i).toMatchObject({ state: "handed-off", billId: `bill-${n}`,
      handedBy: A, exceptionReason: "" });
    const b = t.payables.bills.find((x) => x.id === `bill-${n}`)!;
    expect(b).toMatchObject({ supplierId: "sup-s1", number: "INV-9001",
      issueDate: "2026-11-26", dueDate: "2026-12-26", state: "draft",
      source: "hand", printedTotal: null });
    expect(b.lines.map((l) => [l.description, l.net, l.vat, l.account,
      l.taxCode])).toEqual([["Line ol-1", 3_500_000, 175_000, "6110", "SR"],
      ["Docking stations", 1, 0, "6110", "SR"]]);
    // Handed off once: not again while Payables holds it.
    expect(act(t, handoff("pi-1"))).toBe(t);
    expect(act(t, bill([["ol-1", 1, 1]], { id: "pi-1" }))).toBe(t);
    expect(act(t, { type: "pur-inv-delete", id: "pi-1", by: A })).toBe(t);
  });

  it("a bill that does not match needs a finance seat or GM and a reason",
    () => {
      const s = act(received(), bill([["ol-1", 10_000, 500_000]]));
      expect(act(s, handoff("pi-1"))).toBe(s);
      expect(act(s, handoff("pi-1", { exceptionReason: "Agreed by phone" })))
        .toBe(s);
      const gm = as(s, "gm");
      expect(act(gm, handoff("pi-1", { by: B }))).toBe(gm);
      const t = act(gm, handoff("pi-1", { by: B,
        exceptionReason: "Price rise agreed in writing" }));
      expect(t.purchase.invoices[0]).toMatchObject({ state: "handed-off",
        exceptionReason: "Price rise agreed in writing", handedBy: B });
    });

  it("hands over again after Payables declines, replacing the bill", () => {
    const s = act(received(), bill([["ol-1", 10_000, 350_000]]),
      handoff("pi-1"));
    const first = s.purchase.invoices[0]!.billId!;
    const d = setBill(s, first, "declined");
    expect(world(d.payables).bills.find((b) => b.id === first)!.state)
      .toBe("declined");
    const t = act(d, handoff("pi-1"));
    const again = t.purchase.invoices[0]!.billId!;
    expect(again).not.toBe(first);
    expect(t.payables.bills.some((b) => b.id === again)).toBe(true);
  });

  it("changes nothing when Payables refuses the bill", () => {
    // An account Payables does not take as an expense account.
    const o = order({ lines: [line("ol-1", { account: "1010" })] });
    const s = act(start([o]), receive([["ol-1", 10_000]]),
      bill([["ol-1", 10_000, 350_000]]));
    expect(act(s, handoff("pi-1"))).toBe(s);
  });
});

describe("audit of goods receipt and bills", () => {
  const ctx = (s: ReturnType<typeof start>): AuditCtx => ({ s,
    d: {} as AuditCtx["d"], who: "Mariam", make: (action, area, subject,
      summary) => ({ action, area, actorId: A, on: "2026-11-30", subject,
      summary }) });

  it("writes one line per action, names and numbers, never an amount",
    () => {
      const s0 = start();
      const s1 = act(s0, receive([["ol-1", 10_000]]));
      const s2 = act(s1, bill([["ol-1", 10_000, 350_000]]));
      const steps: [ReturnType<typeof start>, GrAction][] = [
        [s0, receive([["ol-1", 10_000]])],
        [s1, { type: "pur-gr-undo", id: "grn-1", by: A }],
        [s1, bill([["ol-1", 10_000, 350_000]])],
        [s2, bill([["ol-1", 9_000, 350_000]], { id: "pi-1" })],
        [s2, { type: "pur-inv-delete", id: "pi-1", by: A }],
        [s2, handoff("pi-1")],
      ];
      for (const [s, a] of steps) {
        const line = grAudit(a, ctx(s));
        expect(line).not.toBeNull();
        expect(line!.summary).toMatch(/GRN-0001|PI-0001/);
        expect(line!.summary).toContain("PO-0003");
        expect(line!.summary).not.toMatch(/350|3500|10000|AED/);
      }
    });
});

describe("words", () => {
  it("has Arabic for every key with the same placeholders", () => {
    const ph = (t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) =>
      m[1]).sort();
    for (const k of Object.keys(EN_GR) as (keyof typeof EN_GR)[]) {
      expect(AR_GR[k], k).toBeTruthy();
      expect(ph(AR_GR[k]), k).toEqual(ph(EN_GR[k]));
      expect(k).toMatch(/^(gr|inv)\./);
      expect(EN_GR[k]).not.toMatch(/\bbank\b|approved/i);
    }
  });
});
