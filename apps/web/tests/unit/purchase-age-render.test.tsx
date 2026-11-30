import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import type { Bill, World } from "../../src/payables/model";
import { Performance } from "../../src/purchase/Reports";
import { usePur } from "../../src/purchase/usePur";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";
import { ctx, P, PAY, TODAY } from "./purchase-rep-fixture";

useFreshStory();
afterEach(cleanup);

/** Supplier ageing on the Suppliers page, with hand-built bills. */
const bill = (id: string, supplierId: string, dueDate: string,
  net: number, state: Bill["state"] = "booked"): Bill => ({ id,
  supplierId, number: `SB-${id}`, issueDate: "2026-09-01", dueDate,
  lines: [{ id: `${id}-l`, description: "Goods", net, vat: 0,
    account: "6110", taxCode: "SR" }], printedTotal: null, state,
  source: "hand", fromDraft: null, fileHash: null, dupReason: "",
  by: "emp-f", on: "2026-09-01", submittedBy: null, decidedBy: null,
  decidedOn: null, decideReason: "" });

const FULL: World = { ...PAY, bills: [
  bill("x1", "sup-a", "2026-10-06", 123_400),
  bill("x2", "sup-b", "2026-12-01", 500_000),
  bill("x3", "sup-a", "2026-11-01", 77_700, "draft")] };
const EMPTY: World = { ...PAY, bills: [] };

function Hand(p: { pay: World | null }) {
  const pur = usePur();
  const c = ctx(P, pur.lang);
  const x = { ...pur, p: P, pay: p.pay, today: TODAY,
    supplier: c.supplier, centre: c.centre };
  return <Performance pur={x} />;
}

function Lang(p: { ar: boolean; children: ReactNode }) {
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setLang(p.ar ? "ar" : "en");
    setReady(true);
  }, [p.ar, setLang]);
  return ready ? <>{p.children}</> : null;
}

function show(pay: World | null, o: { role?: Role; hide?: boolean;
  ar?: boolean } = {}) {
  return render(
    <LocaleProvider>
      <Lang ar={o.ar === true}>
        <DemoProvider source={source}>
          <ToastProvider>
            <As role={o.role ?? "hr"} hide={o.hide === true}>
              <Hand pay={pay} /></As>
          </ToastProvider>
        </DemoProvider>
      </Lang>
    </LocaleProvider>);
}

describe("supplier ageing section", () => {
  it("shows the buckets, totals, the waiting note and opens a row",
    async () => {
      const { container } = show(FULL);
      await screen.findByRole("heading", { level: 2,
        name: "Supplier ageing: what is owed" });
      const text = container.textContent ?? "";
      for (const want of ["Not yet due", "31 to 60 days", "No due date",
        "Total owed", "1,234.00", "5,000.00", "6,234.00", "45 days",
        "1 bill is in draft or waiting for sign-off"]) {
        expect(text).toContain(want);
      }
      const rows = container.querySelectorAll("section tbody tr");
      expect(rows.length).toBe(2);
      const btns = screen.getAllByRole("button", { name: "Alpha Trading" });
      const btn = btns[btns.length - 1]!;
      fireEvent.click(btn);
      expect(btn.getAttribute("aria-expanded")).toBe("true");
      expect(container.querySelector('a[href="#/payables/bills/x1"]'))
        .not.toBeNull();
      expect(container.textContent).toContain("45 days past due");
    });

  it("sorts by the oldest overdue", async () => {
    const { container } = show(FULL);
    await screen.findByRole("heading", { level: 2,
      name: "Supplier ageing: what is owed" });
    const cell = () => container.querySelector("section tbody tr td");
    expect(cell()?.textContent).toBe("Beta Supplies");
    const sel = container.querySelectorAll("section select");
    fireEvent.change(sel[sel.length - 1]!, { target: { value: "oldest" } });
    expect(cell()?.textContent).toBe("Alpha Trading");
  });

  for (const ar of [false, true]) {
    it(`reads (${ar ? "ar" : "en"}) and hides every amount`, async () => {
      const { container } = show(FULL, { hide: true, ar });
      await screen.findAllByRole("heading", { level: 2 });
      const text = container.textContent ?? "";
      expect(text).toContain(ar ? "أعمار مستحقات الموردين"
        : "Supplier ageing");
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("says plainly when nothing is owed", async () => {
    const { container } = show(EMPTY);
    await screen.findAllByRole("heading", { level: 2 });
    expect(container.textContent).toContain("No booked bill is waiting " +
      "to be paid");
  });

  it("says plainly when Payables is off", async () => {
    const { container } = show(null);
    await screen.findAllByRole("heading", { level: 2 });
    expect(container.textContent).toContain("Payables is off, so there " +
      "are no supplier bills to age here.");
  });
});

describe("supplier ageing is Payables' data", () => {
  it("shows a manager no ageing and no Payables link", async () => {
    const { container } = show(FULL, { role: "manager" });
    await screen.findByRole("heading", { level: 1,
      name: "Supplier performance" });
    const text = container.textContent ?? "";
    expect(text).not.toContain("Supplier ageing");
    expect(text).not.toContain("1 bill is in draft");
    expect(container.querySelector('a[href^="#/payables"]')).toBeNull();
    expect(container.querySelectorAll("select").length).toBe(1);
  });

  for (const role of ["hr", "gm"] as const) {
    it(`shows ${role} the ageing`, async () => {
      const { container } = show(FULL, { role });
      await screen.findByRole("heading", { level: 2,
        name: "Supplier ageing: what is owed" });
      expect(screen.getByRole("combobox", { name: "Sort ageing by" }))
        .toBeTruthy();
      expect(screen.getByRole("combobox", { name: "Sort suppliers by" }))
        .toBeTruthy();
      expect(container.textContent).toContain("45 days");
    });
  }
});
