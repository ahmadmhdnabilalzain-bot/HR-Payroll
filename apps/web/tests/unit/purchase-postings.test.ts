import { purchaseNet } from "@payroll/engine";
import { afterEach, describe, expect, expectTypeOf, it } from "vitest";
import type { OtherPosting } from "../../src/ledger/derive";
import type { DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import {
  postingsBalance,
  purchasePostings,
  purchasePostingsWith,
  type PurchasePosting,
} from "../../src/purchase/postings";
import { NO_STOCK } from "../../src/purchase/ports";
import {
  A, act, bill, handoff, line, order, receive, setBill, start,
} from "./purchase-gr.fixture";

afterEach(() => setTenantConfig(null));

const p = (s: DemoState) => purchasePostings(s, "S");
const of = (s: DemoState, id: string) => p(s).find((j) => j.id === id);

/** Net movement on an account over the journals (credit positive). */
const net = (js: readonly PurchasePosting[], acct: string): bigint =>
  js.reduce((a, j) => a + j.lines.reduce((b, l) => l.account === acct
    ? b + l.credit - l.debit : b, 0n), 0n);

const balanced = (js: readonly PurchasePosting[]) => js.every((j) =>
  j.lines.reduce((a, l) => a + l.debit, 0n) ===
  j.lines.reduce((a, l) => a + l.credit, 0n));

describe("goods received not billed", () => {
  it("one receipt: Dr the line's account, Cr 2020, net of VAT", () => {
    const s = act(start(), receive([["ol-1", 4_000]]));
    expect(p(s)).toEqual([{ id: "auto:purchase:grn:grn-1",
      date: "2026-11-25", by: A, ruleId: "purchase-grni",
      detail: "GRN-0001 (PO-0003): goods received not billed",
      lines: [{ account: "6110", debit: 1_400_000n, credit: 0n },
        { account: "2020", debit: 0n, credit: 1_400_000n }] }]);
  });

  it("partial receipts each post their own step, grouped by account", () => {
    const o = order({ lines: [line("ol-1"), line("ol-3", { account: "6120",
      unitFils: 1_000 }), line("ol-4", { account: "6110",
      unitFils: 2_000 })] });
    const s = act(start([o]), receive([["ol-1", 1_000], ["ol-3", 2_000],
      ["ol-4", 1_000]]), receive([["ol-1", 2_000]]));
    const js = p(s);
    expect(js.map((j) => j.id)).toEqual(["auto:purchase:grn:grn-1",
      "auto:purchase:grn:grn-2"]);
    expect(js[0]!.lines).toEqual([
      { account: "6110", debit: 352_000n, credit: 0n },
      { account: "6120", debit: 2_000n, credit: 0n },
      { account: "2020", debit: 0n, credit: 354_000n }]);
    expect(js[1]!.lines[0]).toEqual({ account: "6110", debit: 700_000n,
      credit: 0n });
    expect(balanced(js)).toBe(true);
  });

  it("telescopes: three receipts of 333 at 1 fils make 0, 1, 0", () => {
    const o = order({ lines: [line("ol-2", { qtyMilli: 999,
      unitFils: 1 })] });
    const s = act(start([o]), receive([["ol-2", 333]]),
      receive([["ol-2", 333]]), receive([["ol-2", 333]]));
    const js = p(s);
    // The zero journals are left out; the total is the whole line's.
    expect(js.map((j) => j.id)).toEqual(["auto:purchase:grn:grn-2"]);
    expect(net(js, "2020")).toBe(BigInt(purchaseNet(999, 1)));
    // Billed in full and booked: exactly nothing left in 2020.
    const t = setBill(act(s, bill([["ol-2", 999, 1]]), handoff("pi-1")),
      "bill-1", "booked");
    expect(t.purchase.invoices[0]!.billId).toBe("bill-1");
    expect(net(p(t), "2020")).toBe(0n);
  });

  it("an undone receipt removes its journal", () => {
    const s = act(start(), receive([["ol-1", 1_000]]),
      receive([["ol-1", 1_000]]));
    const u = act(s, { type: "pur-gr-undo", id: "grn-2", by: A });
    expect(p(u).map((j) => j.id)).toEqual(["auto:purchase:grn:grn-1"]);
  });

  it("stock on puts an item line on the stock account", () => {
    const s = act(start(), receive([["ol-2", 999]]));
    const on = { on: true, account: "1310", hasItem: () => true };
    expect(purchasePostingsWith(s, on)[0]!.lines[0]!.account).toBe("1310");
    expect(purchasePostingsWith(s, NO_STOCK)[0]!.lines[0]!.account)
      .toBe("6110");
  });
});

describe("clearing when Payables books the bill", () => {
  // 360 against 350 is outside the price tolerance: the purchasing
  // seat may not hand it over; the GM does, with a reason.
  const handed = () => {
    const s = act(start(), receive([["ol-1", 10_000], ["ol-2", 999]]),
      bill([["ol-1", 10_000, 360_000], ["ol-2", 999, 1]]));
    expect(act(s, handoff("pi-1"))).toBe(s);
    return act({ ...s, role: "gm" }, handoff("pi-1", {
      exceptionReason: "Supplier price rise agreed" }));
  };

  it("a draft, waiting or declined bill clears nothing", () => {
    const base = handed();
    const billId = base.purchase.invoices[0]!.billId!;
    for (const st of ["draft", "waiting", "declined"] as const) {
      expect(of(setBill(base, billId, st), "auto:purchase:clear:pi-1"))
        .toBeUndefined();
    }
    for (const st of ["booked", "paid"] as const) {
      const t = setBill(base, billId, st, "2026-11-29");
      const j = of(t, "auto:purchase:clear:pi-1")!;
      expect(j).toMatchObject({ date: "2026-11-29", by: "emp-001",
        ruleId: "purchase-grni-clear" });
      // At the ORDER price, so 2020 goes back to exactly zero.
      expect(j.lines.at(-1)).toEqual({ account: "2020",
        debit: 3_500_001n, credit: 0n });
      expect(net(p(t), "2020")).toBe(0n);
      expect(balanced(p(t))).toBe(true);
    }
  });

  it("an undone decision removes the clearing journal", () => {
    const s = setBill(act(start(), receive([["ol-1", 4_000]]),
      bill([["ol-1", 4_000, 350_000]]), handoff("pi-1")), "bill-1",
    "booked");
    expect(of(s, "auto:purchase:clear:pi-1")).toBeDefined();
    const back = { ...s, payables: { ...s.payables, bills: s.payables.bills
      .map((b) => b.id === "bill-1" ? { ...b, state: "waiting" as const,
        decidedBy: null, decidedOn: null } : b) } };
    expect(of(back, "auto:purchase:clear:pi-1")).toBeUndefined();
  });

  it("partial bills clear no more than was received", () => {
    const s = act(start(), receive([["ol-1", 3_000]]),
      bill([["ol-1", 2_000, 350_000]]), handoff("pi-1"));
    const t = setBill(s, "bill-1", "booked");
    expect(net(p(t), "2020")).toBe(350_000n);
  });
});

describe("the journals as a whole", () => {
  const busy = (): DemoState => {
    const o2 = order({ id: "po-2", number: "PO-0004", lines: [
      line("ol-1", { qtyMilli: 3_333, unitFils: 333 })] });
    const s = act(start([order(), o2]), receive([["ol-1", 5_000],
      ["ol-2", 333]]), receive([["ol-1", 1_111]], { orderId: "po-2" }),
    receive([["ol-1", 5_000], ["ol-2", 666]]),
    receive([["ol-1", 2_222]], { orderId: "po-2" }),
    bill([["ol-1", 10_000, 350_000], ["ol-2", 999, 1]]), handoff("pi-1"),
    bill([["ol-1", 3_333, 333]], { orderId: "po-2",
      supplierRef: "INV-2" }), handoff("pi-2"));
    return setBill(setBill(s, "bill-1", "booked"), "bill-2", "booked");
  };

  it("balances, nets 2020 to zero, ids unique and stable", () => {
    const s = busy();
    const js = p(s);
    expect(js.length).toBeGreaterThanOrEqual(5);
    expect(postingsBalance(js)).toBe(0n);
    expect(balanced(js)).toBe(true);
    expect(net(js, "2020")).toBe(0n);
    const ids = js.map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(p(s)).toEqual(js);
    expect(purchasePostings(s, "B")).toEqual(js);
    expect(js.every((j) => j.lines.every((l) => l.debit >= 0n &&
      l.credit >= 0n && (l.debit === 0n) !== (l.credit === 0n)))).toBe(true);
  });

  it("is the ledger hook's OtherPosting shape", () => {
    expectTypeOf<PurchasePosting>().toMatchTypeOf<OtherPosting>();
    const x: OtherPosting[] = p(busy());
    expect(x.length).toBeGreaterThan(0);
  });
});
