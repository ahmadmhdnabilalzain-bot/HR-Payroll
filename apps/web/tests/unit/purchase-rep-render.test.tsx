import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Overview } from "../../src/purchase/Overview";
import { PurchaseView } from "../../src/purchase/PurchaseView";
import { Commitments, Performance } from "../../src/purchase/Reports";
import { usePur } from "../../src/purchase/usePur";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";
import { ctx, P, PAY, TODAY } from "./purchase-rep-fixture";
import { useEffect, useState, type ReactNode } from "react";

useFreshStory();
afterEach(cleanup);

type Which = "commit" | "perf" | "home";

/** A page with the hand-built slice in place of the demo's own. */
function Hand(p: { which: Which }) {
  const pur = usePur();
  const c = ctx(P, pur.lang);
  const x = { ...pur, p: P, pay: PAY, today: TODAY, supplier: c.supplier,
    centre: c.centre };
  return p.which === "commit" ? <Commitments pur={x} />
    : p.which === "perf" ? <Performance pur={x} /> : <Overview pur={x} />;
}

/** Sets the page's language before its children mount (the choice
 * is kept between tests, so English is set too). */
function Lang(p: { ar: boolean; children: ReactNode }) {
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setLang(p.ar ? "ar" : "en");
    setReady(true);
  }, [p.ar, setLang]);
  return ready ? <>{p.children}</> : null;
}

function show(body: ReactNode, o: { role?: Role; hide?: boolean;
  ar?: boolean } = {}) {
  return render(
    <LocaleProvider>
      <Lang ar={o.ar === true}>
        <DemoProvider source={source}>
          <ToastProvider>
            <As role={o.role ?? "hr"} hide={o.hide === true}>{body}</As>
          </ToastProvider>
        </DemoProvider>
      </Lang>
    </LocaleProvider>);
}

describe("purchase report pages", () => {
  for (const which of ["commit", "perf", "home"] as const) {
    for (const ar of [false, true]) {
      it(`${which} reads (${ar ? "ar" : "en"}) and hides amounts`,
        async () => {
          const { container } = show(<Hand which={which} />,
            { hide: true, ar });
          await screen.findAllByRole("heading", { level: 1 });
          const text = container.textContent ?? "";
          expect(text.length).toBeGreaterThan(80);
          expect(findMoney(text)).toEqual([]);
        });
    }
  }

  it("commitments shows the orders, totals and the open requisition",
    async () => {
      const { container } = show(<Hand which="commit" />);
      await screen.findAllByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      for (const want of ["PO-0001", "PO-0002", "PO-0003", "1,850.00",
        "REQ-0001", "Overdue", "Alpha Trading"]) {
        expect(text).toContain(want);
      }
      expect(text).not.toContain("PO-0004");
      const link = container.querySelector(
        'a[href="#/purchase/requisitions/req-1"]');
      expect(link).not.toBeNull();
    });

  it("performance opens a supplier's orders in place", async () => {
    const { container } = show(<Hand which="perf" />);
    const btn = await screen.findByRole("button", { name: "Alpha Trading" });
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector('a[href="#/purchase/orders/po-1"]'))
      .not.toBeNull();
    expect(container.textContent).toContain("1 of 2 (50.0%)");
  });

  it("overview tiles link to their pages", async () => {
    const { container } = show(<Hand which="home" />);
    await screen.findAllByRole("heading", { level: 1 });
    for (const to of ["requisitions", "orders", "receipts", "bills",
      "commitments"]) {
      expect(container.querySelector(`a[href="#/purchase/${to}"]`))
        .not.toBeNull();
    }
    expect(container.textContent).toContain("1,850.00");
  });

  it("the untouched demo gives empty states, not blank pages",
    async () => {
      for (const rest of [[], ["commitments"], ["performance"]]) {
        const { container } = show(<PurchaseView rest={rest} />);
        await screen.findAllByRole("heading", { level: 1 });
        expect((container.textContent ?? "").length).toBeGreaterThan(80);
        cleanup();
      }
    });

  it("the IT manager gets the not-available page", async () => {
    const { container } = show(<PurchaseView rest={["commitments"]} />,
      { role: "it" });
    await screen.findByRole("heading", { level: 1,
      name: "Not available" });
    expect(container.textContent).not.toContain("PO-0001");
  });
});
