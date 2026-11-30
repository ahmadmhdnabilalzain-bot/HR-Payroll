// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkBalanced } from "@payroll/engine";
import { waitingCount } from "../../src/demo/approvals";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { accountsFor, type Mode } from "../../src/ledger/accounts";
import { booksPostings } from "../../src/ledger/books";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { ALL_AREAS } from "../../src/nav/areas";
import { posPostings, shiftLines } from "../../src/pos/postings";
import { whyNotDated } from "../../src/pos/rules";
import { positionOf, world as stockWorld } from "../../src/stock/world";
import { adapter } from "../../src/wiring/pos-stock.adapter";
import { stockPort } from "../../src/pos/ports";
import { world } from "../../src/pos/world";
import { as, closeA, d, DAY, go, gm, hr, idOf, mgr, openShift, saleA,
  start, type Walk } from "../helpers/pos";

const src = (s: DemoState, mode: Mode) => ({ today: DAY, mode,
  run: "2026-10", runSigned: false, payLines: null,
  headcounts: new Map<string, number>(), settlements: [], claims: [],
  recon: { loaded: false, signed: false, file: null }, log: s.ledgerLog,
  books: booksPostings(s, mode) });

const onHand = (s: DemoState, code: string): number => {
  const w = stockWorld(s.stock);
  return positionOf(w, w.items.find((i) => i.code === code)!.id).qty;
};

describe("the untouched story does not move", () => {
  it("keeps the headline figures and HR's waiting count", () => {
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("posts nothing, and adds no note, task or count", () => {
    for (const mode of ["B", "S"] as const) {
      expect(posPostings(INITIAL, mode)).toEqual([]);
      const l = buildLedger(src(INITIAL, mode));
      expect(l.journals.filter((j) => j.source === "pos")).toEqual([]);
    }
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      const n = inboxNotes(d, as(role)).filter((x) => /^pos/.test(x.id));
      const t = inboxTasks(d, as(role)).filter((x) => /^pos/.test(x.id));
      expect([n, t]).toEqual([[], []]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("pos."))) {
        expect(a.count?.({ data: d, state: as(role) }) ?? null).toBeNull();
      }
    }
  });
});

describe("a shift posts once, when it closes", () => {
  beforeEach(() => adapter.uninstall());
  afterEach(() => adapter.install());

  const day = (): Walk => {
    let w = go(start(), "hr", openShift(hr, { "10000": 5 }));
    w = go(w, "hr", saleA(w.s, [["PEN-B10", 2], ["NBK-A5", 1]]));
    w = go(w, "hr", saleA(w.s, [["TON-K1", 1]], hr, "card"));
    const first = w.s.pos.sales[0]!;
    w = go(w, "hr", { type: "pos-return", saleId: first.id, lines: [{
      lineId: first.lines[0]!.id, qty: 1 }], reason: "Wrong colour",
    by: hr, on: DAY });
    return w;
  };

  it("posts nothing while the shift is open", () => {
    const w = day();
    expect(w.s.pos.shifts[0]!.status).toBe("open");
    for (const mode of ["B", "S"] as const) {
      expect(posPostings(w.s, mode)).toEqual([]);
    }
  });

  it("books cash, card, sales, VAT and the variance on one journal", () => {
    let w = day();
    const wd = world(w.s.pos);
    const sh = wd.shifts.at(-1)!;
    const cashIn = wd.sales.filter((x) => x.shiftId === sh.id)
      .reduce((a, x) => a + x.payments.filter((p) => p.method === "cash")
        .reduce((b, p) => b + p.amount, 0), 0);
    const refund = w.s.pos.returns[0]!;
    const expected = 50_000 + cashIn - refund.total;
    // Counted AED 3.00 over: 3 x AED 1 coins more than expected is not
    // possible in a count that is whole notes, so count to the nearest.
    const counted = { "10000": 5, "1000": Math.floor((expected - 50_000)
      / 1_000), "100": Math.floor(((expected - 50_000) % 1_000) / 100) + 2,
    };
    const total = 50_000 + counted["1000"] * 1_000 + counted["100"] * 100;
    w = go(w, "hr", closeA(sh.id, counted, "Two extra coins found."));
    const closed = w.s.pos.shifts[0]!;
    expect(closed.variance).toBe(total - expected);
    for (const mode of ["B", "S"] as const) {
      const posts = posPostings(w.s, mode);
      expect(posts.map((x) => x.id)).toEqual(["auto:pos:shift:shift-2"]);
      const p = posts[0]!;
      expect(p.source).toBe("pos");
      expect(() => checkBalanced(p.lines.map((l, i) => ({ account:
        l.account, debit: l.debit as never, credit: l.credit as never,
        no: i })) as never)).not.toThrow();
      const by = Object.fromEntries(p.lines.map((l) => [l.account,
        Number(l.debit - l.credit)]));
      const cash = mode === "B" ? "1010" : "1095";
      expect(by[cash]).toBe(cashIn - refund.total + closed.variance);
      expect(by["1330"]).toBe(world(w.s.pos).sales.filter((x) =>
        x.shiftId === sh.id).reduce((a, x) => a + x.payments.filter((q) =>
        q.method === "card").reduce((b, q) => b + q.amount, 0), 0));
      const sales = world(w.s.pos).sales.filter((x) => x.shiftId === sh.id);
      expect(by["4010"]).toBe(-(sales.reduce((a, x) => a + x.net, 0) -
        refund.net));
      expect(by["2310"]).toBe(-(sales.reduce((a, x) => a + x.vat, 0) -
        refund.vat));
      expect(by["6320"]).toBe(-closed.variance);
      expect(p.date).toBe(DAY);
    }
  });

  it("is on the ledger once however often rebuilt, and it balances", () => {
    let w = day();
    w = go(w, "hr", closeA("shift-2", { "10000": 5 }, "Counted the float " +
      "only"));
    for (const mode of ["B", "S"] as const) {
      const a = buildLedger(src(w.s, mode));
      const b = buildLedger(src(w.s, mode));
      const mine = a.journals.filter((j) => j.source === "pos");
      expect(mine).toHaveLength(1);
      expect(mine.map((j) => j.id)).toEqual(b.journals.filter((j) =>
        j.source === "pos").map((j) => j.id));
      expect(trialOf(a.journals, mode, true).balanced).toBe(true);
      expect(a.exceptions).toEqual([]);
      const open = new Set(accountsFor(mode).map((x) => x.code));
      for (const l of mine[0]!.lines) expect(open.has(l.account)).toBe(true);
    }
  });

  it("puts no cost of sale in the till's journal", () => {
    let w = day();
    w = go(w, "hr", closeA("shift-2", { "10000": 5 }, "Counted the float " +
      "only"));
    const accounts = posPostings(w.s, "B")[0]!.lines.map((l) => l.account);
    expect(accounts).not.toContain("5510");
    expect(accounts).not.toContain("1320");
  });

  it("is a separate figure from the seeded shift, which posts nothing",
    () => {
      expect(world(INITIAL.pos).shifts).toHaveLength(1);
      expect(posPostings(INITIAL, "B")).toEqual([]);
    });

  it("a balanced shift with no variance has no over-short line", () => {
    const lines = shiftLines({ count: 1, returns: 0, net: 1_000, vat: 50,
      total: 1_050, cashSales: 1_050, cardSales: 0, cashRefunds: 0,
      cardRefunds: 0, retNet: 0, retVat: 0, expected: 1_050,
      queued: 0 }, 0, "B");
    expect(lines.map((l) => l.account)).toEqual(["1010", "4010", "2310"]);
  });

  it("refuses a day in a closed month, as the other books do", () => {
    expect(whyNotDated([], "2026-09-15")).toBe("locked");
    expect(whyNotDated([], DAY)).toBeNull();
    const w = start();
    const late = go(w, "hr", { ...openShift(), on: "2026-09-15" } as never);
    expect(late.s.pos).toBe(w.s.pos);
  });
});

describe("the stock port", () => {
  afterEach(() => adapter.install());

  const withShift = (): Walk => go(start(), "gm", openShift(gm));

  it("ON: a sale takes stock out at average cost, and stock posts the " +
    "cost", () => {
    adapter.install();
    expect(stockPort().present).toBe(true);
    let w = withShift();
    expect(onHand(w.s, "CBL-C6")).toBe(370);
    w = go(w, "gm", saleA(w.s, [["CBL-C6", 2], ["PEN-B10", 1]], gm));
    expect(onHand(w.s, "CBL-C6")).toBe(368);
    const out = w.s.stock.moves.filter((m) => m.kind === "out");
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ qty: 2, reason: "sale",
      ref: "POS T1-0006", value: 600 });
    const l = buildLedger(src(w.s, "B"));
    const stock = l.journals.filter((j) => j.source === "stock");
    expect(stock).toHaveLength(1);
    expect(stock[0]!.lines.map((x) => x.account).sort()).toEqual(["1320",
      "5510"]);
    expect(trialOf(l.journals, "B", true).balanced).toBe(true);
  });

  it("ON: a manager's sale still moves stock; a void puts it back", () => {
    adapter.install();
    let w = go(start(), "manager", openShift(mgr));
    w = go(w, "manager", saleA(w.s, [["CBL-C6", 3]], mgr));
    expect(onHand(w.s, "CBL-C6")).toBe(367);
    w = go(w, "manager", { type: "pos-void", saleId: "sale-6",
      reason: "Entered twice", by: mgr, on: DAY });
    expect(onHand(w.s, "CBL-C6")).toBe(370);
    expect(w.s.stock.moves.filter((m) => m.kind === "void")).toHaveLength(
      1);
  });

  it("ON: a part return puts back only what came back, and is idempotent",
    () => {
      adapter.install();
      let w = withShift();
      w = go(w, "gm", saleA(w.s, [["CBL-C6", 10]], gm));
      expect(onHand(w.s, "CBL-C6")).toBe(360);
      const sale = w.s.pos.sales[0]!;
      const ret = (n: number) => go(w, "gm", { type: "pos-return",
        saleId: sale.id, lines: [{ lineId: sale.lines[0]!.id, qty: n }],
        reason: "Wrong tin", by: gm, on: DAY });
      w = ret(4);
      expect(onHand(w.s, "CBL-C6")).toBe(364);
      w = ret(6);
      expect(onHand(w.s, "CBL-C6")).toBe(370);
    });

  it("ON: refuses more than is on hand, as stock does", () => {
    adapter.install();
    const w = withShift();
    expect(go(w, "gm", saleA(w.s, [["CBL-C6", 371]], gm)).s.pos)
      .toBe(w.s.pos);
    expect(go(w, "gm", saleA(w.s, [["CBL-C6", 370]], gm)).s.pos.sales)
      .toHaveLength(1);
  });

  it("ON: a product may only link to a real stock item", () => {
    adapter.install();
    const w = go(start(), "hr", { type: "pos-product-add", by: hr, on: DAY,
      fields: { sku: "TST-01", barcode: "6290009990011", name: "T",
        nameAr: "", unitPrice: 100, vat: "SR", stockCode: "NOPE-1",
        active: true, category: "gifts" } });
    expect(w.s.pos.products).toHaveLength(0);
  });

  it("OFF: the sale goes through, nothing leaves stock, no cost posts",
    () => {
      adapter.uninstall();
      expect(stockPort().present).toBe(false);
      let w = withShift();
      w = go(w, "gm", saleA(w.s, [["CBL-C6", 371]], gm));
      expect(w.s.pos.sales).toHaveLength(1);
      expect(onHand(w.s, "CBL-C6")).toBe(370);
      expect(w.s.stock.moves).toEqual([]);
      const l = buildLedger(src(w.s, "B"));
      expect(l.journals.filter((j) => j.source === "stock")).toEqual([]);
      // Any stock code is accepted when there is no stock to link to.
      const p = go(start(), "hr", { type: "pos-product-add", by: hr,
        on: DAY, fields: { sku: "TST-01", barcode: "6290009990011",
          name: "T", nameAr: "", unitPrice: 100, vat: "SR",
          stockCode: "NOPE-1", active: true, category: "gifts" } });
      expect(p.s.pos.products).toHaveLength(1);
    });

  it("a till sale is not affected by the invoice adapter's own refs", () => {
    adapter.install();
    expect(idOf(INITIAL, "PAP-A4")).toBe("pos-s5");
  });
});
