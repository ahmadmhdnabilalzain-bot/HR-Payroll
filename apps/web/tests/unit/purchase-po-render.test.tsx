import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { PurchaseView } from "../../src/purchase/PurchaseView";
import type { OrderInput } from "../../src/purchase/reduce-po";
import type { PurchaseAction } from "../../src/purchase/state";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { source } from "../helpers/show";

/**
 * The order pages and the settings page, rendered in English and
 * Arabic: an order sent in its second version, a draft, and a signed-
 * off requisition to start from. The demo's seed (purchase/seed.ts)
 * holds PO-0001..3 and REQ-0001..2, so the rows made here are PO-0004,
 * PO-0005 and REQ-0003 (order lines from pol-8). Each page has a
 * heading and something to read; with Hide amounts on no figure reads
 * as an amount.
 */
const DAY = "2026-11-30";
const ME = "emp-028";
const order = (over: Partial<OrderInput> = {}): OrderInput => ({ id: "",
  supplierId: "sup-s1", costCentre: "CC-110", reqId: null, rfqId: null,
  lines: [{ id: "", description: "Laptop", qtyMilli: 2000,
    unitFils: 150_000, taxCode: "SR", account: "6110", itemId: null },
  { id: "", description: "Bag", qtyMilli: 2000, unitFils: 15_000,
    taxCode: "SR", account: "6110", itemId: null }],
  terms: { payDays: 30, deliveryDate: "2026-12-20", deliverTo: "HQ",
    notes: "" }, ...over });
const send: [Role, PurchaseAction][] = [
  ["hr", { type: "pur-po-submit", id: "po-4", by: ME, on: DAY }],
  ["manager", { type: "pur-po-decide", id: "po-4", verdict: "sign-off",
    reason: "", by: "emp-001", on: DAY }],
  ["hr", { type: "pur-po-send", id: "po-4", by: ME, on: DAY }]];
const SEED: [Role, PurchaseAction][] = [
  ["hr", { type: "pur-po-save", order: order(), by: ME, on: DAY }],
  ...send,
  ["hr", { type: "pur-po-revise", id: "po-4", reason: "Price change",
    by: ME, on: DAY }],
  ["hr", { type: "pur-po-save", order: order({ id: "po-4", lines: [
    { id: "pol-8", description: "Laptop", qtyMilli: 3000,
      unitFils: 145_000, taxCode: "SR", account: "6110", itemId: null }] }),
  by: ME, on: DAY }],
  ...send,
  ["hr", { type: "pur-po-save", order: order({ supplierId: "sup-s3" }),
    by: ME, on: DAY }],
  ["hr", { type: "pur-req-save", req: { id: "", title: "Chairs",
    costCentre: "CC-110", neededBy: "2026-12-22", note: "",
    lines: [{ description: "Chair", qtyMilli: 4000, estUnitFils: 45_000,
      account: "6110", itemId: null }] }, by: ME, on: DAY }],
  ["hr", { type: "pur-req-submit", id: "req-3", by: ME, on: DAY }],
  ["manager", { type: "pur-req-decide", id: "req-3", verdict: "sign-off",
    reason: "", by: "emp-001", on: DAY }],
];

function Seeded(p: { role: Role; hide: boolean; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const as = (role: Role) => dispatch({ type: "sign-in", role,
      meId: null, seatGrants: [], readOnly: false } as never);
    for (const [role, a] of SEED) { as(role); dispatch(a); }
    as(p.role);
    if (p.hide) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.hide]);
  return ready ? <>{p.children}</> : null;
}

function show(rest: string[], role: Role = "hr", hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <Seeded role={role} hide={hide}><PurchaseView rest={rest} />
          </Seeded>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const PAGES: string[][] = [["orders"], ["orders", "new"],
  ["orders", "new", "from", "req:req-3"], ["orders", "po-4"],
  ["orders", "po-5"], ["orders", "po-5", "edit"], ["orders", "nope"],
  ["settings"]];

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("order and settings pages", () => {
  for (const lang of ["en", "ar"] as const) {
    for (const rest of PAGES) {
      it(`${lang} /${rest.join("/")} reads and hides amounts`, async () => {
        localStorage.setItem("prefs", JSON.stringify({ lang }));
        const { container } = show(rest, "hr", true);
        await screen.findByRole("heading", { level: 1 });
        const text = container.textContent ?? "";
        expect(text.length).toBeGreaterThan(60);
        expect(findMoney(text)).toEqual([]);
        if (lang === "ar") expect(text).toMatch(/[؀-ۿ]/);
      });
    }
  }

  it("shows the order, its route, versions and steps", async () => {
    const r = show(["orders", "po-4"]);
    await screen.findByRole("heading", { level: 1, name: "PO-0004 v2" });
    const text = r.container.textContent ?? "";
    expect(text).toContain("Gulf Peak Technology Trading LLC");
    expect(text).toContain("Department head: signed off by");
    expect(text).toContain("Version 1");
    expect(text).toContain("Quantity changed: Laptop");
    expect(text).toContain("Line removed: Bag");
    expect(text).toContain("Receive goods");
    expect(text).toContain("Match a bill");
    expect(text).toContain("Download PDF");
    expect(text).toContain("4,567.50");
    fireEvent.click(screen.getByRole("button", { name: "Show version 1" }));
    expect(r.container.textContent).toContain("Bag");
  });

  it("lists orders with a search", async () => {
    const r = show(["orders"]);
    await screen.findByRole("heading", { level: 1, name: "Purchase orders" });
    expect(r.container.textContent).toContain("5 of 5 orders shown");
    fireEvent.change(screen.getByLabelText("Search"),
      { target: { value: "stationery" } });
    expect(r.container.textContent).toContain("2 of 5 orders shown");
    expect(r.container.textContent).toContain("PO-0005");
    expect(r.container.textContent).not.toContain("PO-0005 v1");
  });

  it("starts an order from a requisition without a supplier", async () => {
    const r = show(["orders", "new", "from", "req:req-3"]);
    await screen.findByRole("heading", { level: 1,
      name: "New purchase order" });
    expect(r.container.textContent).toContain("requisition REQ-0003");
    expect((screen.getByDisplayValue("Chair") as HTMLInputElement).value)
      .toBe("Chair");
  });

  it("routes a sample amount on the settings page", async () => {
    const r0 = show(["settings"]);
    await screen.findByRole("heading", { level: 1,
      name: "Purchase settings" });
    fireEvent.change(screen.getByLabelText("A net amount to try"),
      { target: { value: "6000" } });
    expect(r0.container.textContent).toContain(
      "Signed off by: Department head, General manager.");
  });

  for (const role of ["manager", "it"] as const) {
    it(`gives ${role} no settings and no figure`, async () => {
      const r = show(["settings"], role);
      await screen.findByRole("heading", { level: 1,
        name: "Not available" });
      expect(findMoney(r.container.textContent ?? "")).toEqual([]);
    });
  }
});
