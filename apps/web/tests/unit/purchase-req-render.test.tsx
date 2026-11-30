import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { PurchaseView } from "../../src/purchase/PurchaseView";
import type { PurchaseAction } from "../../src/purchase/state";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { source } from "../helpers/show";

/**
 * The requisition and quote pages, rendered in English and Arabic with
 * a signed-off requisition and a request with two quotes. Each has a
 * heading and something to read; with Hide amounts on no figure reads
 * as an amount; the IT seat gets the not-available page. The demo's
 * seed (purchase/seed.ts) holds REQ-0001 and REQ-0002, so the rows made
 * here are REQ-0003 and REQ-0004 (lines from ln-8).
 */
const DAY = "2026-11-30";
const SEED: [Role, PurchaseAction][] = [
  ["hr", { type: "pur-req-save", req: { id: "", title: "Office chairs",
    costCentre: "CC-110", neededBy: "2026-12-20", note: "",
    lines: [{ description: "Chair", qtyMilli: 4000, estUnitFils: 45_000,
      account: "6110", itemId: null }] }, by: "emp-028", on: DAY }],
  ["hr", { type: "pur-req-submit", id: "req-3", by: "emp-028", on: DAY }],
  ["manager", { type: "pur-req-decide", id: "req-3", verdict: "sign-off",
    reason: "", by: "emp-001", on: DAY }],
  ["hr", { type: "pur-req-save", req: { id: "", title: "Desks",
    costCentre: "CC-110", neededBy: "2026-12-20", note: "",
    lines: [{ description: "Desk", qtyMilli: 2000, estUnitFils: 0,
      account: "6110", itemId: null }] }, by: "emp-028", on: DAY }],
  ["hr", { type: "pur-rfq-save", rfq: { id: "", reqId: "req-3", title: "",
    costCentre: "", lines: [], supplierIds: ["sup-s1", "sup-s3"] },
  by: "emp-028", on: DAY }],
  ["hr", { type: "pur-rfq-quote", id: "rfq-1", quote: { supplierId:
    "sup-s1", leadDays: 4, validUntil: "2026-12-31", note: "",
  prices: { "ln-10": 44_000 } }, by: "emp-028", on: DAY }],
  ["hr", { type: "pur-rfq-quote", id: "rfq-1", quote: { supplierId:
    "sup-s3", leadDays: 9, validUntil: "2026-12-31", note: "",
  prices: { "ln-10": 41_500 } }, by: "emp-028", on: DAY }],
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

const PAGES: string[][] = [["requisitions"], ["requisitions", "new"],
  ["requisitions", "req-3"], ["requisitions", "req-4"],
  ["requisitions", "req-4", "edit"], ["requisitions", "nope"],
  ["rfq"], ["rfq", "new"], ["rfq", "new", "from", "req-3"],
  ["rfq", "rfq-1"], ["rfq", "nope"]];

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("requisition and quote pages", () => {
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

  it("shows the route, the comparison and the recommendation", async () => {
    const r = show(["requisitions", "req-3"]);
    await screen.findByRole("heading", { level: 1, name: "Requisition " +
      "REQ-0003" });
    expect(r.container.textContent).toContain("Department head");
    expect(r.container.textContent).toContain("Signed off, Khalid");
    expect(r.container.textContent).toContain("RFQ-0001 (Open)");
    expect(r.container.textContent).toContain("1,800.00");
    cleanup();
    const q = show(["rfq", "rfq-1"]);
    await screen.findByRole("heading", { level: 1, name: "Quotes RFQ-0001" });
    const t = q.container.textContent ?? "";
    expect(t).toContain("Recommended: Desert Rose Stationery Trading");
    expect(t).toContain("415.00");
    expect(t).toContain("Award the quote");
  });

  it("a department head reads quotes but cannot award them", async () => {
    const q = show(["rfq", "rfq-1"], "manager");
    await screen.findByRole("heading", { level: 1 });
    expect(q.container.textContent).not.toContain("Award the quote");
    expect(q.container.textContent).toContain("The purchasing officer");
  });

  it("gives the IT seat the not-available page", async () => {
    const r = show(["requisitions", "req-3"], "it");
    await screen.findByRole("heading", { level: 1, name: "Not available" });
    expect(r.container.textContent).not.toContain("REQ-0003");
  });
});
