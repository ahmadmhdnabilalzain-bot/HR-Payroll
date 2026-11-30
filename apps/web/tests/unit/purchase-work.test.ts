import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import type { PurchaseState, Requisition } from "../../src/purchase/model";
import {
  nextStep, purchaseNotes, purchaseTasks, waitingCount, waitingFor,
} from "../../src/purchase/work";
import { findMoney } from "../../src/ui/moneyScan";
import { P } from "./purchase-rep-fixture";

const d = buildDemoData();

/** P plus a requisition waiting for a department head and an order
 * waiting for the General manager (its first step signed). */
const W: PurchaseState = {
  ...P,
  requisitions: [...P.requisitions, {
    ...P.requisitions[0]!, id: "req-w", number: "REQ-0009",
    title: "Printer paper", state: "waiting", signs: [], by: "emp-a",
    submittedBy: "emp-a", on: "2026-11-20" } satisfies Requisition],
  orders: [...P.orders, { ...P.orders[0]!, id: "po-w", number: "PO-0009",
    state: "waiting", route: ["department-head", "gm"], by: "emp-h",
    submittedBy: "emp-h", signs: [{ role: "department-head", by: "emp-m",
      on: "2026-11-19", verdict: "sign-off", reason: "" }] }],
};

const as = (role: Role, meId: string, p: PurchaseState = W,
  extra: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, meId, purchase: p, ...extra });

describe("purchase work items", () => {
  it("is empty for the untouched demo, for every seat", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      const s = { ...INITIAL, role };
      expect(waitingCount(s, "emp-x")).toBe(0);
      expect(purchaseTasks(d, s)).toEqual([]);
      expect(purchaseNotes(d, s)).toEqual([]);
    }
  });

  it("finds the next unsigned step of a route", () => {
    expect(nextStep(W.requisitions[2]!)).toBe("department-head");
    expect(nextStep(W.orders[5]!)).toBe("gm");
  });

  it("asks a department head for the requisition, not its maker", () => {
    expect(waitingFor(as("manager", "emp-m"), "emp-m").reqs.map((r) =>
      r.number)).toEqual(["REQ-0009"]);
    expect(waitingFor(as("manager", "emp-a"), "emp-a").reqs).toEqual([]);
    expect(waitingFor(as("gm", "emp-g"), "emp-g").reqs).toEqual([]);
  });

  it("asks the General manager for the order at the gm step", () => {
    expect(waitingFor(as("gm", "emp-g"), "emp-g").orders.map((o) =>
      o.number)).toEqual(["PO-0009"]);
    expect(waitingFor(as("manager", "emp-m"), "emp-m").orders).toEqual([]);
  });

  it("someone who signed an earlier step is not asked again", () => {
    const p: PurchaseState = { ...W, orders: W.orders.map((o) =>
      o.id === "po-w" ? { ...o, route: ["department-head",
        "department-head"] } : o) };
    expect(waitingFor(as("manager", "emp-m", p), "emp-m").orders)
      .toEqual([]);
    expect(waitingFor(as("manager", "emp-z", p), "emp-z").orders.length)
      .toBe(1);
  });

  it("gives buyers goods due today or overdue, finance bills", () => {
    const hr = waitingFor(as("hr", "emp-h"), "emp-h", "2026-11-20");
    expect(hr.due.map((o) => o.number)).toEqual(["PO-0001"]);
    expect(hr.bills.map((i) => i.number)).toEqual(["PI-0003"]);
    expect(waitingFor(as("hr", "emp-h"), "emp-h", "2026-11-25").due.map(
      (o) => o.number)).toEqual(["PO-0001", "PO-0002"]);
    expect(waitingFor(as("manager", "emp-m"), "emp-m").due).toEqual([]);
    expect(waitingFor(as("manager", "emp-m"), "emp-m").bills).toEqual([]);
  });

  it("the default day is the last date stamped in the slice", () => {
    expect(waitingCount(as("hr", "emp-h"), "emp-h")).toBe(2);
    expect(waitingCount(as("gm", "emp-g"), "emp-g")).toBe(3);
  });

  it("gives nothing to seats that cannot work Purchase", () => {
    expect(waitingCount(as("it", "emp-i"), "emp-i")).toBe(0);
    expect(waitingCount(as("employee", "emp-e"), "emp-e")).toBe(0);
    expect(waitingCount(as("gm", "emp-g", W, { readOnly: true }),
      "emp-g")).toBe(0);
    expect(purchaseNotes(d, as("it", "emp-i"))).toEqual([]);
  });

  it("makes To-do rows with Arabic, links and no amount", () => {
    const rows = purchaseTasks(d, as("gm", "emp-g"));
    expect(rows.map((r) => r.id)).toEqual(["pur-po-task:po-w",
      "pur-due-task:po-1", "pur-inv-task:pi-3"]);
    expect(rows[0]!.href).toBe("#/purchase/orders/po-w");
    expect(rows[1]!.href).toBe("#/purchase/receipts/new/po-1");
    expect(rows[0]!.title).toBe("Sign off a purchase order: PO-0009");
    expect(rows[0]!.ar?.title).toContain("PO-0009");
    for (const r of rows) {
      expect(findMoney(`${r.title} ${r.detail}`)).toEqual([]);
      expect(r.id).not.toContain("/");
    }
  });

  it("makes bell rows for asks and for decisions on my own", () => {
    const mine = purchaseNotes(d, as("manager", "emp-a"));
    expect(mine.map((n) => n.id)).toEqual(["pur-req-done:req-1:emp-a:y",
      "pur-req-done:req-2:emp-a:y"]);
    expect(mine[0]!.level).toBe("info");
    const head = purchaseNotes(d, as("manager", "emp-m"));
    expect(head[0]!.id).toBe("pur-req-ask:req-w:emp-m");
    expect(head[0]!.href).toBe("#/purchase/requisitions/req-w");
    expect(head[0]!.ar?.title).toBe("طلب شراء بانتظار توقيعك");
    for (const n of [...mine, ...head]) {
      expect(findMoney(`${n.title} ${n.body}`)).toEqual([]);
    }
  });
});
