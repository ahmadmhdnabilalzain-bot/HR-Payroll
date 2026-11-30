import { act, cleanup, fireEvent, render, screen } from
  "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { PurchaseView } from "../../src/purchase/PurchaseView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";

/**
 * The purchase documents as a sheet (UX review P2 to P11, P14): the
 * requisition, order, receipt and bill pages of the demo's own story,
 * with sign off in the title row, the match result first, numbers on
 * the right and no copy that contradicts the figures beside it.
 */
async function show(rest: string[], role: Role = "gm", hide = false) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><PurchaseView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
  return r;
}

vi.setConfig({ testTimeout: 120_000 });
afterEach(() => { cleanup(); localStorage.clear(); });

describe("purchase documents", () => {
  it("the order is a sheet with numbers on the right", async () => {
    const r = await show(["orders", "po-s2"]);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("PO-0002");
    expect(r.container.querySelector("article[data-doc]")).not.toBeNull();
    const ends = [...r.container.querySelectorAll("th[data-end]")]
      .map((x) => x.textContent);
    expect(ends).toEqual(expect.arrayContaining(["Ordered", "Net"]));
    expect(r.container.textContent).not.toContain("1 lines");
  });

  it("the orders list is a table, one row per order, no v1", async () => {
    const r = await show(["orders"]);
    const links = [...r.container.querySelectorAll("table a")]
      .map((a) => a.textContent);
    expect(links).toEqual(expect.arrayContaining(["PO-0002"]));
    expect(r.container.textContent).not.toContain("PO-0002 v1");
    expect(r.container.querySelector("th[data-end]")?.textContent)
      .toBe("Total");
  });

  it("the receipt does not say nothing moves into stock", async () => {
    const r = await show(["receipts", "grn-s2"]);
    const text = r.container.textContent ?? "";
    expect(text).not.toContain("0 item lines");
    expect(text).not.toContain("this receipt has no value");
    expect(text).toContain("2,040.00");
  });

  it("the bill that does not match says so first, with a signed gap",
    async () => {
      const r = await show(["bills", "pi-s3"]);
      const status = r.container.querySelector("p[role=status]");
      expect(status?.textContent).toContain("Does not match");
      expect(status?.hasAttribute("data-bad")).toBe(true);
      expect(r.container.textContent).toContain("+");
      expect(r.container.querySelector("th[data-end]")).not.toBeNull();
    });

  it("a signer sees Sign off and Decline in the title row", async () => {
    const r = await show(["requisitions", "req-s2"], "manager");
    const row = screen.getByRole("heading", { level: 1 }).parentElement
      ?.parentElement;
    expect(row?.textContent).toContain("Sign off");
    expect(row?.textContent).toContain("Decline");
    expect(r.container.textContent).toContain(
      "Waiting for you to sign off.");
    expect(r.container.textContent).not.toContain("Waiting for the");
    // The reason box opens only after Decline is pressed.
    expect(screen.queryByLabelText(/Reason to decline/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(screen.getByLabelText(/Reason to decline/)).not.toBeNull();
  });

  it("hidden amounts leave no figure on a document", async () => {
    for (const rest of [["orders", "po-s2"], ["receipts", "grn-s2"],
      ["bills", "pi-s3"], ["requisitions", "req-s2"], ["orders"]]) {
      const r = await show(rest, "gm", true);
      expect(findMoney(r.container.textContent ?? "")).toEqual([]);
      cleanup();
    }
  });
});
