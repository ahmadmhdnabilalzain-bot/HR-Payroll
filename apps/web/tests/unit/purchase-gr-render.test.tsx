import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type DemoState } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { world } from "../../src/payables/world";
import { MatchForm, MatchList, MatchPage } from "../../src/purchase/Bills";
import { ReceiptForm, ReceiptList, ReceiptPage } from
  "../../src/purchase/Receipts";
import { usePur, type Pur } from "../../src/purchase/usePur";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { act, bill, handoff, receive, start } from "./purchase-gr.fixture";

/**
 * Every area 4 page, rendered on rows made by the reducers: each has a
 * heading and something to read; with Hide amounts on no figure reads
 * as an amount; with Payables off the bill pages say so plainly.
 */
const rows = (): DemoState => act(start(), receive([["ol-1", 4_000]]),
  bill([["ol-1", 4_000, 350_000]]), bill([["ol-1", 1_000, 350_000]],
    { supplierRef: "INV-2" }), handoff("pi-2"));

function Harness(p: { s: DemoState; off?: boolean;
  view: (pur: Pur) => ReactNode }) {
  const real = usePur();
  const pur: Pur = { ...real, me: "emp-028", p: p.s.purchase,
    state: { ...real.state, purchase: p.s.purchase,
      payables: p.s.payables },
    pay: p.off === true ? null : world(p.s.payables) };
  return <>{p.view(pur)}</>;
}

function show(view: (pur: Pur) => ReactNode, hide: boolean, off = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role="hr" hide={hide}>
            <Harness s={rows()} off={off} view={view} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(cleanup);

const PAGES: [string, (pur: Pur) => ReactNode][] = [
  ["receipts", (pur) => <ReceiptList pur={pur} />],
  ["receipt form", (pur) => <ReceiptForm pur={pur} orderId="po-1" />],
  ["receipt", (pur) => <ReceiptPage pur={pur} id="grn-1" />],
  ["receipt gone", (pur) => <ReceiptPage pur={pur} id="grn-9" />],
  ["bills", (pur) => <MatchList pur={pur} />],
  ["bill form", (pur) => <MatchForm pur={pur} orderId="po-1" />],
  ["bill entered", (pur) => <MatchPage pur={pur} id="pi-1" />],
  ["bill handed", (pur) => <MatchPage pur={pur} id="pi-2" />],
];

describe("goods receipt and bill pages", () => {
  for (const [name, view] of PAGES) {
    it(`${name} reads, and hides every amount`, async () => {
      const { container } = show(view, true);
      await screen.findByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("shows the three-way match and the Payables state", async () => {
    const { container } = show((pur) => <MatchPage pur={pur} id="pi-2" />,
      false);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toContain("Three-way match");
    expect(text).toContain("With Payables: draft.");
    expect(text).toContain("Matched");
  });

  it("the receipt page names the accrual in words", async () => {
    const { container } = show((pur) => <ReceiptPage pur={pur}
      id="grn-1" />, false);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain("debit 6110");
    expect(container.textContent).toContain("credit 2020");
  });

  for (const [name, view] of PAGES.filter(([n]) => n.startsWith("bill"))) {
    it(`${name} says Payables is off and offers nothing`, async () => {
      const { container } = show(view, false, true);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).toContain("Payables is off: orders " +
        "close when goods are received; there is no bill to match");
      expect(container.querySelector("button[type=button]:not([aria-" +
        "haspopup])")).toBeNull();
    });
  }
});
