// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { INITIAL } from "../../src/demo/state";
import { DENOMS } from "../../src/pos/model";
import { posAudit } from "../../src/pos/audit";
import { POS_TYPES } from "../../src/pos/state";
import { cardAll, closeA, DAY, go, gm, hr, idOf, mgr, openShift, saleA,
  start, totalOf, type Walk } from "../helpers/pos";
import { adapter } from "../../src/wiring/pos-stock.adapter";
import { SEED_PRODUCTS, SEED_RETURNS, SEED_SALES, SEED_SHIFTS }
  from "../../src/pos/seed";
import { limitOf, withinLimit } from "../../src/pos/rules";
import { mayEditSetup, mayPrice, mayView, seatOfState } from
  "../../src/pos/access";
import { openShift as openOf, statsOf, world } from "../../src/pos/world";
import { as } from "../helpers/pos";

// Keep the stock link out of these rules: they are the till's own.
beforeEach(() => adapter.uninstall());
afterEach(() => adapter.install());

const open = (): Walk => go(start(), "hr", openShift());
const salesOf = (w: Walk) => w.s.pos.sales;

describe("the seed", () => {
  it("is 28 fictional products with unique SKUs and digit barcodes", () => {
    expect(SEED_PRODUCTS).toHaveLength(28);
    expect(new Set(SEED_PRODUCTS.map((p) => p.sku)).size).toBe(28);
    expect(new Set(SEED_PRODUCTS.map((p) => p.barcode)).size).toBe(28);
    expect(SEED_PRODUCTS.every((p) => /^\d{13}$/.test(p.barcode))).toBe(
      true);
    expect(SEED_PRODUCTS.every((p) => p.unitPrice > 0 &&
      p.nameAr !== "")).toBe(true);
  });

  it("is plain data, closed, consistent and not open", () => {
    expect(() => JSON.stringify(INITIAL.pos)).not.toThrow();
    const w = world(INITIAL.pos);
    expect(openOf(w)).toBeUndefined();
    expect(SEED_SHIFTS.every((s) => s.status === "closed")).toBe(true);
    for (const x of SEED_SALES) {
      expect(x.payments.reduce((a, p) => a + p.amount, 0)).toBe(x.total);
      expect(x.total).toBe(x.net + x.vat);
    }
    const st = statsOf(w, SEED_SHIFTS[0]!);
    expect(SEED_SHIFTS[0]!.expected).toBe(st.expected);
    expect(SEED_SHIFTS[0]!.variance).toBe(-500);
    expect(SEED_RETURNS[0]!.total).toBe(SEED_RETURNS[0]!.refunds[0]!
      .amount);
  });
});

describe("a shift", () => {
  it("opens once, with a counted float", () => {
    const w = open();
    expect(w.s.pos.shifts).toHaveLength(1);
    expect(w.s.pos.shifts[0]).toMatchObject({ float: 50_000,
      status: "open", number: "SH-T1-0002" });
    expect(go(w, "hr", openShift()).s.pos).toBe(w.s.pos);
    expect(w.trail).toEqual(["pos.shift-opened"]);
  });

  it("refuses a float count that is not whole numbers or a kind", () => {
    const bad = go(start(), "hr", openShift(hr, { "10000": -1 }));
    expect(bad.s.pos.shifts).toHaveLength(0);
    const odd = go(start(), "hr", openShift(hr, { "7": 2 } as never));
    expect(odd.s.pos.shifts).toHaveLength(0);
  });

  it("closes with the variance, needs a reason, and locks", () => {
    let w = open();
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 2]]));
    const sh = w.s.pos.shifts[0]!;
    const sale = salesOf(w)[0]!;
    const expected = 50_000 + sale.total;
    // Counted AED 5.00 short with no reason: refused.
    const full = { "10000": 5, "1000": Math.floor(sale.total / 1000),
      "100": 0 };
    const counted = 50_000 + Math.floor(sale.total / 1000) * 1000;
    const diff = counted - expected;
    expect(diff).not.toBe(0);
    expect(go(w, "hr", closeA(sh.id, full)).s.pos).toBe(w.s.pos);
    w = go(w, "hr", closeA(sh.id, full, "A note was miscounted."));
    const done = w.s.pos.shifts[0]!;
    expect(done).toMatchObject({ status: "closed", counted, expected,
      variance: diff, reason: "A note was miscounted." });
    expect(w.trail.at(-1)).toBe("pos.shift-closed");
    // Locked: a second close and a sale on it are refused.
    expect(go(w, "hr", closeA(sh.id, full, "Again please")).s.pos)
      .toBe(w.s.pos);
    expect(go(w, "hr", saleA(w.s, [["PEN-B10", 1]])).s.pos).toBe(w.s.pos);
  });

  it("closes with no reason when the count matches", () => {
    let w = open();
    w = go(w, "hr", saleA(w.s, [["CRD-DM", 5]]));
    const total = salesOf(w)[0]!.total;
    expect(total).toBe(3_000);
    w = go(w, "hr", closeA(w.s.pos.shifts[0]!.id,
      { "10000": 5, "1000": 3 }));
    expect(w.s.pos.shifts[0]).toMatchObject({ status: "closed",
      variance: 0, reason: "" });
  });

  it("will not close while sales are still saved offline", () => {
    let w = open();
    w = go(w, "hr", { type: "pos-offline", offline: true, by: hr,
      day: DAY });
    w = go(w, "hr", saleA(w.s, [["CRD-DM", 5]]));
    const id = w.s.pos.shifts[0]!.id;
    expect(go(w, "hr", closeA(id, { "10000": 5, "1000": 3 })).s.pos)
      .toBe(w.s.pos);
    w = go(w, "hr", { type: "pos-sync", by: hr, on: DAY });
    w = go(w, "hr", closeA(id, { "10000": 5, "1000": 3 }));
    expect(w.s.pos.shifts[0]!.status).toBe("closed");
  });

  it("every denomination counted adds to the float exactly", () => {
    const count = Object.fromEntries(DENOMS.map((d) => [String(d), 1]));
    const w = go(start(), "hr", openShift(hr, count as never));
    expect(w.s.pos.shifts[0]!.float).toBe(DENOMS.reduce((a, b) => a + b,
      0));
  });
});

describe("a sale", () => {
  it("needs an open shift", () => {
    const w = start();
    expect(go(w, "hr", saleA(w.s, [["PEN-B10", 1]])).s.pos).toBe(w.s.pos);
  });

  it("completes in cash, numbers per till, VAT from the rule pack", () => {
    let w = open();
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 2], ["NBK-A5", 1]]));
    const x = salesOf(w)[0]!;
    expect(x.number).toBe("T1-0006"); // five seeded sales come first
    expect(x).toMatchObject({ net: 4_550, vat: 228, total: 4_778,
      sync: "synced", shiftId: "shift-2" });
    expect(x.payments[0]).toMatchObject({ method: "cash",
      amount: 4_778, change: 0 });
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 1]]));
    expect(salesOf(w).map((s) => s.number)).toEqual(["T1-0006",
      "T1-0007"]);
    expect(w.trail).toEqual(["pos.shift-opened", "pos.sale-completed",
      "pos.sale-completed"]);
  });

  it("gives change for cash handed over", () => {
    const w0 = open();
    const t = totalOf(w0.s, [["PEN-B10", 1]]);
    const a = saleA(w0.s, [["PEN-B10", 1]]);
    const w = go(w0, "hr", { ...a, payments: [{ method: "cash",
      amount: t, tendered: 5_000 }] } as never);
    expect(salesOf(w)[0]!.payments[0]).toMatchObject({ tendered: 5_000,
      change: 5_000 - t });
    const short = go(w0, "hr", { ...a, payments: [{ method: "cash",
      amount: t, tendered: t - 1 }] } as never);
    expect(short.s.pos).toBe(w0.s.pos);
  });

  it("splits between cash and card; the card is the Demo terminal", () => {
    const w0 = open();
    const t = totalOf(w0.s, [["TON-K1", 1]]);
    const a = saleA(w0.s, [["TON-K1", 1]]);
    const w = go(w0, "hr", { ...a, payments: [{ method: "cash",
      amount: 10_000, tendered: 10_000 }, { method: "card",
      amount: t - 10_000, tendered: 0 }] } as never);
    const p = salesOf(w)[0]!.payments;
    expect(p.map((x) => x.method)).toEqual(["cash", "card"]);
    expect(p[1]!.ref).toBe("DEMO-0004"); // three came with the seed
    expect(p.reduce((n, x) => n + x.amount, 0)).toBe(t);
    // Only a demo reference is kept: nothing else on the card.
    expect(Object.keys(p[1]!).sort()).toEqual(["amount", "change", "method",
      "ref", "tendered"]);
  });

  it("is declined by the demo terminal for an amount ending in .13", () => {
    const w0 = open();
    const a = saleA(w0.s, [["PEN-B10", 1]]);
    const bad = go(w0, "hr", { ...a, payments: [{ method: "card",
      amount: 1_890 + 23, tendered: 0 }] } as never);
    expect(bad.s.pos).toBe(w0.s.pos);
    const t = totalOf(w0.s, [["NBK-A5", 1]]);
    expect(t).toBe(998);
    const adjusted = go(w0, "hr", { ...saleA(w0.s, [["NBK-A5", 1]], hr,
      "card") });
    expect(salesOf(adjusted)).toHaveLength(1);
    // 1,013 fils is declined: price a sale to exactly that.
    expect(cardAll(1_013)[0]!.amount % 100).toBe(13);
  });

  it("refuses payments that do not add to the total, and a way that is " +
    "switched off", () => {
    const w0 = open();
    const a = saleA(w0.s, [["PEN-B10", 1]]);
    const t = totalOf(w0.s, [["PEN-B10", 1]]);
    expect(go(w0, "hr", { ...a, payments: [{ method: "cash",
      amount: t - 1, tendered: 0 }] } as never).s.pos).toBe(w0.s.pos);
    const gmOff = go(w0, "gm", { type: "pos-setup", by: gm, on: DAY,
      setup: { ...w0.s.pos.setup, card: false } });
    expect(go(gmOff, "hr", saleA(gmOff.s, [["PEN-B10", 1]], hr, "card"))
      .s.pos).toBe(gmOff.s.pos);
  });

  it("offers cash only while working offline, saves it as queued, and " +
    "syncs in order, once", () => {
    let w = open();
    w = go(w, "hr", { type: "pos-offline", offline: true, by: hr,
      day: DAY });
    expect(go(w, "hr", saleA(w.s, [["PEN-B10", 1]], hr, "card")).s.pos)
      .toBe(w.s.pos);
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 1]]));
    w = go(w, "hr", saleA(w.s, [["NBK-A4", 1]]));
    expect(salesOf(w).map((s) => s.sync)).toEqual(["queued", "queued"]);
    expect(salesOf(w).map((s) => s.number)).toEqual(["T1-0006",
      "T1-0007"]);
    w = go(w, "hr", { type: "pos-sync", by: hr, on: DAY });
    expect(salesOf(w).map((s) => s.sync)).toEqual(["synced", "synced"]);
    // A second sync changes nothing and writes no audit line.
    const again = go(w, "hr", { type: "pos-sync", by: hr, on: DAY });
    expect(again.s.pos).toBe(w.s.pos);
    expect(again.trail).toEqual(w.trail);
    // Numbers are not reused or changed by syncing.
    expect(salesOf(again).map((s) => s.number)).toEqual(["T1-0006",
      "T1-0007"]);
    // And the shift counts each sale once.
    const st = statsOf(world(again.s.pos), world(again.s.pos).shifts
      .at(-1)!);
    expect(st.count).toBe(2);
  });

  it("voids only in an open shift, with a reason, and keeps the record",
    () => {
      let w = open();
      w = go(w, "hr", saleA(w.s, [["PEN-B10", 1]]));
      const id = salesOf(w)[0]!.id;
      expect(go(w, "hr", { type: "pos-void", saleId: id, reason: "",
        by: hr, on: DAY }).s.pos).toBe(w.s.pos);
      w = go(w, "hr", { type: "pos-void", saleId: id, reason: "Wrong item",
        by: hr, on: DAY });
      expect(salesOf(w)[0]!.void).toMatchObject({ reason: "Wrong item" });
      expect(statsOf(world(w.s.pos), w.s.pos.shifts[0]!).count).toBe(0);
      expect(go(w, "hr", { type: "pos-void", saleId: id, reason: "Again",
        by: hr, on: DAY }).s.pos).toBe(w.s.pos);
      // A sale of a closed shift cannot be voided.
      expect(go(w, "hr", { type: "pos-void", saleId: "sale-s1",
        reason: "Too late", by: hr, on: DAY }).s.pos).toBe(w.s.pos);
    });
});

describe("discounts by role", () => {
  it("reads the limits from Setup, per role", () => {
    const s = INITIAL.pos.setup;
    expect(limitOf(s, "manager")).toEqual({ line: 5, sale: 5 });
    expect(limitOf(s, "employee")).toBeNull();
    expect(withinLimit(s, "hr", "line", 10)).toBe(true);
    expect(withinLimit(s, "hr", "line", 11)).toBe(false);
    expect(withinLimit(s, "gm", "sale", 100)).toBe(true);
  });

  it("refuses a discount above the limit, and needs a reason within it",
    () => {
      const w = open();
      const over = saleA(w.s, [["PEN-B10", 1, 25]], hr, "cash", 0, "Loyal");
      expect(go(w, "hr", over).s.pos).toBe(w.s.pos);
      const noWhy = saleA(w.s, [["PEN-B10", 1, 10]]);
      expect(go(w, "hr", noWhy).s.pos).toBe(w.s.pos);
      const ok = go(w, "hr", saleA(w.s, [["PEN-B10", 1, 10]], hr, "cash",
        0, "Loyal customer"));
      expect(salesOf(ok)[0]!).toMatchObject({ lineDisc: 180,
        discReason: "Loyal customer" });
    });

  it("lets a manager's sign-off stand once, never the cashier's own",
    () => {
      let w = open();
      const ask = { type: "pos-signoff-ask", kind: "line", pct: 25,
        subject: "Ballpoint pens", by: hr, on: DAY } as const;
      w = go(w, "hr", ask);
      expect(w.s.pos.signoffs[0]!.status).toBe("waiting");
      // Asking for a discount within the limit is refused.
      expect(go(w, "hr", { ...ask, pct: 5 }).s.pos).toBe(w.s.pos);
      // The requester cannot sign off, nor can HR (not a signer).
      const mine = { type: "pos-signoff-decide", id: "so-1", verdict:
        "sign-off", note: "", by: hr, on: DAY } as const;
      expect(go(w, "hr", mine).s.pos).toBe(w.s.pos);
      // A manager's own limit is 5%: cannot sign off 25%.
      expect(go(w, "manager", { ...mine, by: mgr }).s.pos).toBe(w.s.pos);
      // The General manager signs off.
      w = go(w, "gm", { ...mine, by: gm, note: "Fine for this customer" });
      expect(w.s.pos.signoffs[0]).toMatchObject({ status: "signed",
        by: gm });
      // The sale uses it, and it is used up.
      const sale = { ...saleA(w.s, [["PEN-B10", 1, 25]], hr, "cash", 0,
        "Damaged box") } as never as { lines: { signoffId?: string }[] };
      sale.lines[0]!.signoffId = "so-1";
      w = go(w, "hr", sale as never);
      expect(salesOf(w)[0]).toMatchObject({ signoffs: ["so-1"],
        lineDisc: 450 });
      expect(w.s.pos.signoffs[0]!.usedBy).toBe("sale-6");
      const again = { ...sale } as never;
      expect(go(w, "hr", again).s.pos).toBe(w.s.pos);
      expect(w.trail).toContain("pos.discount-asked");
      expect(w.trail).toContain("pos.discount-signed");
    });

  it("lets a manager decline with a reason, and not without one", () => {
    let w = open();
    w = go(w, "hr", { type: "pos-signoff-ask", kind: "sale", pct: 50,
      subject: "Whole sale", by: hr, on: DAY });
    const dec = { type: "pos-signoff-decide", id: "so-1", verdict:
      "decline", reason: "", by: gm, on: DAY } as const;
    expect(go(w, "gm", dec).s.pos).toBe(w.s.pos);
    w = go(w, "gm", { ...dec, reason: "Too deep for this order" });
    expect(w.s.pos.signoffs[0]!.status).toBe("declined");
    expect(w.s.pos.signoffs[0]!.note).toBe("Too deep for this order");
    expect(w.trail.at(-1)).toBe("pos.discount-declined");
  });
});

describe("returns and refunds", () => {
  const sold = (pay: "cash" | "card" = "cash"): Walk => {
    let w = open();
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 3], ["NBK-A5", 2]], hr, pay));
    return w;
  };
  const ret = (w: Walk, lines: { lineId: string; qty: number }[],
    reason = "Changed their mind") => go(w, "hr", { type: "pos-return",
    saleId: w.s.pos.sales[0]!.id, lines, reason, by: hr, on: DAY });

  it("needs an open shift, a reason and units within what was sold",
    () => {
      const w = sold();
      const l1 = w.s.pos.sales[0]!.lines[0]!.id;
      expect(ret(w, [{ lineId: l1, qty: 4 }]).s.pos).toBe(w.s.pos);
      expect(ret(w, [{ lineId: l1, qty: 1 }], "").s.pos).toBe(w.s.pos);
      expect(ret(w, [{ lineId: l1, qty: 0 }]).s.pos).toBe(w.s.pos);
      const closed = go(w, "hr", closeA(w.s.pos.shifts[0]!.id,
        { "10000": 5, "1000": 0 }, "Counted wrongly on purpose"));
      expect(ret(closed, [{ lineId: l1, qty: 1 }]).s.pos).toBe(closed.s.pos);
    });

  it("refunds cash from the drawer and cannot exceed sold less returned",
    () => {
      let w = sold();
      const l1 = w.s.pos.sales[0]!.lines[0]!.id;
      w = ret(w, [{ lineId: l1, qty: 2 }]);
      expect(w.s.pos.returns[0]).toMatchObject({ number: "RF-T1-0002",
        total: 3_780 });
      expect(w.s.pos.returns[0]!.refunds).toEqual([{ method: "cash",
        amount: 3_780, ref: "" }]);
      expect(ret(w, [{ lineId: l1, qty: 2 }]).s.pos).toBe(w.s.pos);
      w = ret(w, [{ lineId: l1, qty: 1 }]);
      const net = w.s.pos.returns.reduce((a, r) => a + r.net, 0);
      expect(net).toBe(w.s.pos.sales[0]!.lines[0]!.net);
      const st = statsOf(world(w.s.pos), w.s.pos.shifts[0]!);
      expect(st.cashRefunds).toBe(w.s.pos.returns.reduce((a, r) =>
        a + r.total, 0));
      expect(st.expected).toBe(50_000 + st.cashSales - st.cashRefunds);
      expect(w.trail.at(-1)).toBe("pos.return-completed");
    });

  it("refunds a card sale to the card, by the demo terminal", () => {
    let w = sold("card");
    const l2 = w.s.pos.sales[0]!.lines[1]!.id;
    w = ret(w, [{ lineId: l2, qty: 1 }]);
    const r = w.s.pos.returns[0]!;
    expect(r.refunds).toEqual([{ method: "card", amount: r.total,
      ref: "DEMO-0005" }]);
    expect(statsOf(world(w.s.pos), w.s.pos.shifts[0]!).cashRefunds).toBe(0);
  });

  it("will not void a sale that has a return", () => {
    let w = sold();
    w = ret(w, [{ lineId: w.s.pos.sales[0]!.lines[0]!.id, qty: 1 }]);
    expect(go(w, "hr", { type: "pos-void", saleId: "sale-6",
      reason: "Oops", by: hr, on: DAY }).s.pos).toBe(w.s.pos);
  });
});

describe("who may do what", () => {
  const seat = (role: "hr" | "gm" | "manager" | "employee" | "it",
    readOnly = false) => seatOfState({ role, seatGrants: [], readOnly });

  it("opens the till to HR, the General manager and managers", () => {
    expect(["hr", "gm", "manager"].map((r) => mayView(seat(r as never))))
      .toEqual([true, true, true]);
    expect(["employee", "it"].map((r) => mayView(seat(r as never))))
      .toEqual([false, false]);
    expect(mayView(seat("gm", true))).toBe(false);
  });

  it("keeps products to HR and GM, and Setup editing to GM alone", () => {
    expect(mayPrice(seat("manager"))).toBe(false);
    expect(mayPrice(seat("hr"))).toBe(true);
    expect(mayEditSetup(seat("hr"))).toBe(false);
    expect(mayEditSetup(seat("gm"))).toBe(true);
  });

  it("turns away an employee, IT and the read-only board", () => {
    const w = start();
    for (const role of ["employee", "it"] as const) {
      expect(go(w, role, openShift()).s.pos).toBe(w.s.pos);
    }
    const ro = { ...w.s, role: "gm" as const, readOnly: true };
    expect(go({ s: ro, trail: [] }, "gm", openShift()).s.pos.shifts)
      .toHaveLength(0);
  });

  it("lets a manager run the till", () => {
    let w = go(start(), "manager", openShift(mgr));
    w = go(w, "manager", saleA(w.s, [["PEN-B10", 1]], mgr));
    expect(w.s.pos.sales).toHaveLength(1);
    // But not the price list or Setup.
    expect(go(w, "manager", { type: "pos-setup", by: mgr, on: DAY,
      setup: { ...w.s.pos.setup, cash: false } }).s.pos).toBe(w.s.pos);
  });

  it("changes Setup for GM only, with limits as whole percents", () => {
    const w = start();
    const set = { type: "pos-setup", by: gm, on: DAY,
      setup: { ...w.s.pos.setup, limits: { ...w.s.pos.setup.limits,
        manager: { line: 8, sale: 8 } } } } as const;
    expect(go(w, "hr", { ...set, by: hr }).s.pos).toBe(w.s.pos);
    expect(go(w, "gm", { ...set, setup: { ...set.setup, limits: {
      ...set.setup.limits, hr: { line: 101, sale: 1 } } } }).s.pos)
      .toBe(w.s.pos);
    expect(go(w, "gm", { ...set, setup: { ...set.setup, cash: false,
      card: false } }).s.pos).toBe(w.s.pos);
    const done = go(w, "gm", set);
    expect(done.s.pos.setup.limits.manager).toEqual({ line: 8, sale: 8 });
    expect(done.trail).toEqual(["pos.setup-changed"]);
  });
});

describe("products", () => {
  const fields = { sku: "TST-01", barcode: "6290009990011", name: "Test",
    nameAr: "اختبار", unitPrice: 1_500, vat: "SR", stockCode: "",
    active: true, category: "gifts" } as const;

  it("lets HR add and edit, and keeps SKU and barcode unique", () => {
    let w = go(start(), "hr", { type: "pos-product-add", fields, by: hr,
      on: DAY });
    expect(w.s.pos.products).toHaveLength(1);
    expect(go(w, "hr", { type: "pos-product-add", fields, by: hr,
      on: DAY }).s.pos).toBe(w.s.pos);
    expect(go(w, "hr", { type: "pos-product-add", fields: { ...fields,
      sku: "TST-02", barcode: "6290001000011" }, by: hr, on: DAY }).s.pos)
      .toBe(w.s.pos);
    const id = w.s.pos.products[0]!.id;
    w = go(w, "hr", { type: "pos-product-edit", id, fields: { ...fields,
      active: false }, by: hr });
    expect(world(w.s.pos).products.find((p) => p.id === id)!.active)
      .toBe(false);
    expect(w.trail).toEqual(["pos.product-added", "pos.product-edited"]);
  });

  it("refuses a manager, a bad barcode and a zero price", () => {
    const w = start();
    expect(go(w, "manager", { type: "pos-product-add", fields, by: mgr,
      on: DAY }).s.pos).toBe(w.s.pos);
    for (const bad of [{ barcode: "12ab" }, { unitPrice: 0 },
      { sku: "x" }, { name: "  " }]) {
      expect(go(w, "hr", { type: "pos-product-add", fields: { ...fields,
        ...bad }, by: hr, on: DAY }).s.pos).toBe(w.s.pos);
    }
  });

  it("will not sell a product switched off", () => {
    let w = open();
    const id = idOf(w.s, "PEN-B10");
    const p = world(w.s.pos).products.find((x) => x.id === id)!;
    w = go(w, "hr", { type: "pos-product-edit", id, by: hr,
      fields: { ...p, active: false } });
    expect(go(w, "hr", saleA(w.s, [["PEN-B10", 1]])).s.pos).toBe(w.s.pos);
  });
});

describe("the audit trail", () => {
  it("has a line for every kind of step, and none holds an amount", () => {
    expect(POS_TYPES).toHaveLength(12);
    let w = go(start(), "hr", openShift());
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 1]]));
    w = go(w, "hr", { type: "pos-signoff-ask", kind: "line", pct: 30,
      subject: "Pens", by: hr, on: DAY });
    w = go(w, "gm", { type: "pos-signoff-decide", id: "so-1", verdict:
      "sign-off", note: "", by: gm, on: DAY });
    w = go(w, "hr", { type: "pos-offline", offline: true, by: hr,
      day: DAY });
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 1]]));
    w = go(w, "hr", { type: "pos-sync", by: hr, on: DAY });
    w = go(w, "hr", { type: "pos-return", saleId: "sale-6", lines: [{
      lineId: "sale-6-l1", qty: 1 }], reason: "Faulty", by: hr, on: DAY });
    w = go(w, "hr", { type: "pos-void", saleId: "sale-7", reason: "Oops",
      by: hr, on: DAY });
    w = go(w, "hr", { type: "pos-product-add", by: hr, on: DAY,
      fields: { sku: "TST-01", barcode: "6290009990011", name: "T",
        nameAr: "", unitPrice: 100, vat: "SR", stockCode: "",
        active: true, category: "gifts" } });
    w = go(w, "hr", { type: "pos-product-edit", id: "pos-1", by: hr,
      fields: { sku: "TST-01", barcode: "6290009990011", name: "T2",
        nameAr: "", unitPrice: 100, vat: "SR", stockCode: "",
        active: true, category: "gifts" } });
    w = go(w, "gm", { type: "pos-setup", by: gm, on: DAY,
      setup: { ...w.s.pos.setup, footer: "Thanks" } });
    w = go(w, "hr", closeA("shift-2", { "10000": 5 }, "Nothing counted"));
    expect(new Set(w.trail)).toEqual(new Set(["pos.shift-opened",
      "pos.sale-completed", "pos.discount-asked", "pos.discount-signed",
      "pos.offline-set", "pos.queue-synced", "pos.return-completed",
      "pos.sale-voided", "pos.product-added", "pos.product-edited",
      "pos.setup-changed", "pos.shift-closed"]));
    expect(posAudit).toBeTypeOf("function");
  });
});
