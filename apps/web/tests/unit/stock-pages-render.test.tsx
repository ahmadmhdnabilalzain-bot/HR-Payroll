import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { NO_PURCHASE, setPurchasePort, type PurchasePort }
  from "../../src/stock/ports";
import { StockView } from "../../src/stock/StockView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The pages the new Stock depth added, drawn through the real StockView
 * from the demo's own start state (31 items, three warehouses, XFER-2 on
 * its way, hold RES-1, count COUNT-1 open at the site store, three low
 * items). Each has a heading and real rows, none the empty state.
 */
/** The wiring layer installs the real purchase port when the demo
 * builds; this sets the port a test wants just before the page draws. */
function Pin(p: { port: PurchasePort }) {
  setPurchasePort(p.port);
  return null;
}

async function show(rest: string[], role: Role = "hr", hide = false,
  port: PurchasePort = NO_PURCHASE) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><Pin port={port} />
            <StockView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  const h = await screen.findByRole("heading", { level: 1 },
    { timeout: 60_000 });
  return { ...r, h, text: () => r.container.textContent ?? "" };
}
const rowsOf = (c: HTMLElement) =>
  [...c.querySelectorAll("tbody tr")];

vi.setConfig({ testTimeout: 120_000 });
afterEach(() => { cleanup(); setPurchasePort(NO_PURCHASE); });

const fake: PurchasePort = { id: "fake", present: true,
  incoming: () => [{ poId: "po-9", poNumber: "PO-9", lineId: "l1",
    itemCode: "PEN-BL", supplier: "Gulf Paper", qty: 5,
    expected: "2026-11-05", unitCost: 1_200 }],
  requisition: () => null };

describe("Stock depth pages", () => {
  it("Low shows exactly the three low items, each with an order", async () => {
    const { container, text } = await show(["low"]);
    for (const code of ["TON-K1", "NTB-A5", "HND-SP"]) {
      expect(text()).toContain(code);
    }
    expect(container.querySelectorAll("a[href*='/stock/items/']").length)
      .toBeGreaterThanOrEqual(3);
    expect((text().match(/Suggested order: \d+/g) ?? []).length).toBe(3);
    const raise = screen.getAllByRole("button",
      { name: "Raise a reorder request" });
    expect(raise.length).toBe(3);
    expect(text()).not.toContain("Nothing here Nothing");
  });

  it("Locations draws the tree of warehouses, locations and bins",
    async () => {
      const { text } = await show(["locations"]);
      for (const code of ["WH-MAIN", "WH-SITE", "WH-DEPOT", "SHELF-A",
        "A-01", "SITE-B1", "D-01"]) {
        expect(text()).toContain(code);
      }
      expect(text()).toContain("Warehouse");
      expect(text()).toContain("inside WH-MAIN");
    });

  it("Transfers lists XFER-2 in transit; its page has a Receive form",
    async () => {
      const list = await show(["transfers"]);
      expect(list.text()).toContain("XFER-2");
      expect(list.text()).toContain("In transit");
      expect(list.text()).toContain("GLV-NT");
      cleanup();
      const one = await show(["transfers", "xfer-2"]);
      expect(one.h.textContent).toContain("XFER-2");
      expect(screen.getByLabelText("Units received")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Book the receipt" }))
        .toBeTruthy();
    });

  it("Reservations shows res-1 as held", async () => {
    const { text } = await show(["reservations"]);
    expect(text()).toContain("NTB-A5");
    expect(text()).toContain("Training room set-up");
    expect(text()).toContain("8 held, 12 free of 20 on hand");
    expect(screen.getByRole("button",
      { name: "Release the hold RES-1" })).toBeTruthy();
  });

  it("Counts shows count-1 open, and its sheet counted and not", async () => {
    const list = await show(["counts"]);
    expect(list.text()).toContain("COUNT-1");
    expect(list.text()).toContain("2 of 5 lines counted");
    cleanup();
    const sheet = await show(["counts", "count-1"]);
    expect(sheet.h.textContent).toContain("COUNT-1");
    const boxes = ["CLN-FL", "HND-SP", "BIN-LN", "DSF-5L", "SPG-PK"]
      .map((c) => screen.getByLabelText(`${c}: units counted`) as
        HTMLInputElement);
    expect(boxes.map((i) => i.value)).toEqual(["52", "13", "", "", ""]);
    expect(screen.getByRole("button", { name: "Close the count" }))
      .toBeTruthy();
    for (const code of ["CLN-FL", "HND-SP", "BIN-LN", "DSF-5L", "SPG-PK"]) {
      expect(sheet.text()).toContain(code);
    }
  });

  it("By location rows add up to the Valuation total", async () => {
    const { container, text } = await show(["by-place"]);
    expect(rowsOf(container).length).toBeGreaterThan(6);
    expect(text()).toContain("12,120.00");
    const kids = [...container.querySelectorAll("tbody tr")].map((tr) =>
      tr.textContent ?? "");
    const pick = (re: RegExp) => kids.find((t) => re.test(t)) ?? "";
    const num = (t: string) => Number((/AED ([\d,]+\.\d\d)/.exec(t) ??
      [])[1]?.replace(/,/g, "") ?? NaN);
    const own = ["WH-MAIN", "SHELF-A", "A-01 ", "WH-SITE", "SITE-B1",
      "WH-DEPOT", "D-01", "In transit"].map((c) => num(pick(
      new RegExp(`^\\s*${c}`))));
    expect(own.every((n) => !Number.isNaN(n))).toBe(true);
    expect(Math.round(own.reduce((a, n) => a + n, 0) * 100))
      .toBe(1_212_000);
    cleanup();
    const val = await show(["valuation"]);
    expect(val.text()).toContain("12,120.00");
  });

  it("Variances renders its heading and does not throw", async () => {
    const { h, text } = await show(["variances"]);
    expect(h.textContent).toMatch(/variance/i);
    expect(text().length).toBeGreaterThan(100);
  });

  it("Receipts reads with the purchase port absent", async () => {
    const { h, text } = await show(["receipts"]);
    expect(h.textContent).toMatch(/receipt/i);
    expect(text()).toContain("Purchase is not switched on");
    expect(text()).not.toContain("PO-9");
  });

  it("Receipts lists an open line when the purchase port is there",
    async () => {
      const { text, container } = await show(["receipts"], "hr", false,
        fake);
      expect(text()).toContain("PO-9");
      expect(text()).toContain("Gulf Paper");
      expect(text()).toContain("PEN-BL");
      expect(container.querySelector("a[href='#/stock/receipts/po-9/l1']"))
        .not.toBeNull();
      cleanup();
      const form = await show(["receipts", "po-9", "l1"], "hr", false,
        fake);
      expect(form.h.textContent).toBeTruthy();
      expect(form.text()).toContain("PO-9");
    });

  it("the Item page has the Where it is table, one row per place",
    async () => {
      const { container, text } = await show(["items", "item-s6"]);
      expect(screen.getByRole("heading", { level: 2,
        name: "Where it is" })).toBeTruthy();
      expect(text()).toContain("WH-MAIN");
      expect(text()).toContain("A-01");
      const trs = [...container.querySelectorAll("tbody tr")];
      expect(trs.some((t) => /A-01/.test(t.textContent ?? "")
        && /14/.test(t.textContent ?? ""))).toBe(true);
    });

  it("with Hide amounts on, no figure reads as money on any of them",
    async () => {
      for (const rest of [["low"], ["locations"], ["transfers"],
        ["transfers", "xfer-2"], ["reservations"], ["counts"],
        ["counts", "count-1"], ["by-place"], ["variances"], ["receipts"],
        ["items", "item-s6"]]) {
        const { text } = await show(rest, "hr", true);
        expect(text().length, rest.join("/")).toBeGreaterThan(60);
        expect(findMoney(text()), rest.join("/")).toEqual([]);
        cleanup();
      }
    });
});
