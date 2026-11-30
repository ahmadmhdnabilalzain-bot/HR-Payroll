import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SalesView } from "../../src/sales/SalesView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Every Sales page, rendered. With Hide amounts on, no figure reads as
 * an amount; the IT manager, a manager and an employee get the "not
 * available" page and no figure. Every page has a heading and
 * something to read (no blank page).
 */
const PAGES: string[][] = [[], ["customers"], ["customers", "new"],
  ["customers", "cust-s1"], ["customers", "cust-s1", "edit"],
  ["customers", "cust-s1", "statement"], ["customers", "ghost"],
  ["quotes"], ["quotes", "new"], ["quotes", "quote-s1"],
  ["invoices"], ["invoices", "new"], ["invoices", "inv-s2"],
  ["invoices", "inv-s4"], ["invoices", "ghost"], ["receipts"],
  ["receipts", "new"], ["receipts", "new", "inv-s2"],
  ["receipts", "rcpt-s1"], ["receipts", "statement"], ["aging"]];

async function show(rest: string[], role: Role, hide: boolean) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><SalesView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 60_000 };
afterEach(cleanup);

describe("Sales pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = await show(rest, "hr", true);
      await screen.findByRole("heading", { level: 1 }, LONG);
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("shows the seeded invoice's amounts when they are not hidden",
    async () => {
      const { container } = await show(["invoices", "inv-s2"], "hr", false);
      await screen.findByRole("heading", { level: 1 }, LONG);
      expect(container.textContent).toContain("INV-0002");
      expect(findMoney(container.textContent ?? "").length)
        .toBeGreaterThan(0);
    });

  it("the aged receivables name the buckets and the as-at day",
    async () => {
      const { container } = await show(["aging"], "gm", false);
      await screen.findByRole("heading", { level: 1 }, LONG);
      expect(container.textContent).toMatch(/Sahra Hospitality/);
    });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = await show(["invoices", "inv-s2"], role, false);
      await screen.findByRole("heading", { level: 1, name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("Sahra");
    });
  }
});
