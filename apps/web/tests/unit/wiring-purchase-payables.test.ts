import { resolveSector } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { type Action, type DemoState, reduce } from "../../src/demo/state";
import { payBillOf } from "../../src/purchase/match-handoff";
import { payablesPort, REAL_PAYABLES } from "../../src/purchase/ports";
import { postingsBalance, purchasePostings } from
  "../../src/purchase/postings";
import { autoClosed } from "../../src/purchase/receipt-derive";
import { payOf } from "../../src/purchase/reduce-gr";
import { setTenantConfig } from "../../src/tenant/tenant";
import { world } from "../../src/payables/world";
import { adapter } from "../../src/wiring/purchase-payables.adapter";
import { ADAPTERS } from "../../src/wiring/module";
import {
  A, B, bill, handoff, line, order, receive, start,
} from "./purchase-gr.fixture";

/**
 * The real purchase <-> payables wiring, driven through the registry's
 * own `reduce` (slice reducer, then the adapter's effects).
 */
const tenant = (on: boolean) => setTenantConfig(resolveSector("bank",
  { modules: { payables: { enabled: on, flags: {}, settings: {} } } }));
const go = (s: DemoState, ...as: Action[]): DemoState =>
  as.reduce((x, a) => reduce(x, a), s);
const DAY = "2026-11-30";
const decide = (id: string, verdict: "sign-off" | "decline"): Action =>
  ({ type: "pay-bill-decide", id, verdict, by: B, on: DAY,
    reason: "Wrong price" }) as Action;
const submit = (id: string): Action =>
  ({ type: "pay-bill-submit", id, by: A, dupReason: "" }) as Action;

/** Received and billed in full, handed to Payables: a draft bill. */
function handed(): DemoState {
  tenant(true);
  return go(start([order({ lines: [line("ol-1")] })]),
    receive([["ol-1", 10_000]]) as Action,
    bill([["ol-1", 10_000, 350_000]]) as Action,
    handoff("pi-1") as Action);
}
const clears = (s: DemoState) => purchasePostings(s, "S")
  .filter((j) => j.ruleId === "purchase-grni-clear");

afterEach(() => setTenantConfig(null));

describe("purchase <-> payables, Payables on", () => {
  it("is found by the wiring module and the port is the real one", () => {
    tenant(true);
    expect(ADAPTERS).toContain(adapter);
    adapter.install();
    expect(payablesPort()).toBe(REAL_PAYABLES);
  });

  it("hands a draft bill over once; a second hand-off is refused", () => {
    const s = handed();
    const n = s.payables.bills.length;
    expect(n).toBe(1);
    const b = s.payables.bills[0]!;
    expect(b.state).toBe("draft");
    expect(b.supplierId).toBe("sup-s1");
    expect(b.lines).toHaveLength(1);
    expect(b.lines[0]).toMatchObject({ net: 3_500_000, vat: 175_000,
      taxCode: "SR", account: "6110" });
    expect(s.purchase.invoices[0]!.billId).toBe(b.id);
    const again = go(s, handoff("pi-1") as Action);
    expect(again.payables.bills).toHaveLength(1);
    expect(again.purchase.invoices[0]!.billId).toBe(b.id);
  });

  it("creates no supplier: a known one is used as it is", () => {
    const s = handed();
    expect(s.payables.suppliers).toEqual([]);
    expect(world(s.payables).suppliers.some((x) => x.id === "sup-s1"))
      .toBe(true);
  });

  it("refuses a hand-off to a supplier Payables does not hold", () => {
    tenant(true);
    const s0 = go(start([order({ supplierId: "sup-nobody",
      lines: [line("ol-1")] })]), receive([["ol-1", 10_000]]) as Action,
    bill([["ol-1", 10_000, 350_000]]) as Action);
    const s = go(s0, handoff("pi-1") as Action);
    expect(s).toBe(s0);
    expect(s.payables.bills).toHaveLength(0);
    expect(s.purchase.invoices[0]!.state).toBe("entered");
  });

  it("signed off in Payables: billed here, GRNI cleared once", () => {
    const s = go(handed(), submit("bill-1"), decide("bill-1", "sign-off"));
    expect(payBillOf(s.purchase.invoices[0]!, payOf(s))?.state)
      .toBe("booked");
    const all = purchasePostings(s, "S");
    expect(all.map((j) => j.ruleId)).toEqual(["purchase-grni",
      "purchase-grni-clear"]);
    expect(clears(s)).toHaveLength(1);
    expect(postingsBalance(all)).toBe(0n);
    // The accrual is gone: receipt debit and clearing credit net to 0.
    const bal = (acc: string) => all.flatMap((j) => j.lines)
      .filter((l) => l.account === acc)
      .reduce((n, l) => n + l.debit - l.credit, 0n);
    expect(bal("2020")).toBe(0n);
    expect(purchasePostings(s, "S")).toEqual(all);
  });

  it("taken back or undone in Payables: no journal is left", () => {
    const waiting = go(handed(), submit("bill-1"));
    expect(clears(waiting)).toHaveLength(0);
    const back = go(waiting, { type: "pay-bill-takeback", id: "bill-1",
      by: A } as Action);
    expect(back.payables.bills[0]!.state).toBe("draft");
    expect(clears(back)).toHaveLength(0);
    const booked = go(waiting, decide("bill-1", "sign-off"));
    expect(clears(booked)).toHaveLength(1);
    const undone = go(booked, { type: "pay-bill-undo", id: "bill-1",
      by: B } as Action);
    expect(undone.payables.bills[0]!.state).toBe("waiting");
    expect(clears(undone)).toHaveLength(0);
    expect(postingsBalance(purchasePostings(undone, "S"))).toBe(0n);
  });

  it("declined: it may be handed again; only the new bill clears", () => {
    const declined = go(handed(), submit("bill-1"),
      decide("bill-1", "decline"));
    expect(payBillOf(declined.purchase.invoices[0]!, payOf(declined))
      ?.state).toBe("declined");
    expect(clears(declined)).toHaveLength(0);
    const again = go(declined, handoff("pi-1") as Action);
    const inv = again.purchase.invoices[0]!;
    expect(inv.billId).toBe("bill-2");
    expect(again.payables.bills).toHaveLength(2);
    const booked = go(again, submit("bill-2"), decide("bill-2", "sign-off"));
    expect(clears(booked)).toHaveLength(1);
    expect(postingsBalance(purchasePostings(booked, "S"))).toBe(0n);
  });
});

describe("purchase <-> payables, Payables off", () => {
  it("closes at receipt: no bill, no clearing, no crash", () => {
    tenant(false);
    adapter.uninstall();
    expect(payablesPort().available).toBe(false);
    const o = order({ lines: [line("ol-1")] });
    const s0 = start([o]);
    const s = go(s0, receive([["ol-1", 10_000]]) as Action);
    expect(s.purchase.receipts).toHaveLength(1);
    expect(autoClosed(s.purchase, o, payOf(s))).toBe(true);
    expect(go(s, bill([["ol-1", 10_000, 350_000]]) as Action,
      handoff("pi-1") as Action)).toBe(s);
    expect(s.payables.bills).toEqual(s0.payables.bills);
    const j = purchasePostings(s, "S");
    expect(j.map((x) => x.ruleId)).toEqual(["purchase-grni"]);
    expect(postingsBalance(j)).toBe(0n);
  });
});
