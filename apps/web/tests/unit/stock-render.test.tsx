import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, vi, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AmountInput } from "../../src/stock/Bits";
import { StockView } from "../../src/stock/StockView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Every Stock page, rendered. With Hide amounts on, no figure reads as
 * an amount; the IT manager, a manager and an employee get the "not
 * available" page and no figure at all. Every page has a heading and
 * something to read (no blank page).
 */
const PAGES: string[][] = [[], ["items"], ["items", "new"],
  ["items", "item-s1"], ["items", "item-s2", "edit"], ["items", "ghost"],
  ["movements"], ["movements", "new"], ["movements", "new", "item-s3"],
  ["movements", "new", "item-s3", "out"],
  ["movements", "new", "item-s3", "adjust"], ["low"], ["valuation"]];

async function show(rest: string[], role: Role, hide: boolean) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><StockView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

describe("Stock pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = await show(rest, "hr", true);
      await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("every page says the valuation method", async () => {
    for (const rest of [[], ["items"], ["movements"], ["low"],
      ["valuation"]]) {
      const { container } = await show(rest, "gm", false);
      await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
      expect(container.textContent).toContain("weighted average cost");
      cleanup();
    }
  });

  it("the overview tiles and the category chips read", async () => {
    const o = await show([], "gm", false);
    await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
    for (const label of ["Items", "Low stock", "Movements", "Stock value",
      "Locations", "In transit", "Held", "Open counts"]) {
      expect(o.container.textContent).toContain(label);
    }
    expect(o.container.textContent).not.toContain("only method");
    expect(o.container.textContent).toContain("12,120.00");
    cleanup();
    const l = await show(["items"], "gm", false);
    await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
    const g = screen.getByRole("group", { name: "Filter by category" });
    expect(g.querySelectorAll("button[aria-pressed]").length).toBe(5);
    expect(l.container.textContent).toContain("Office supplies");
  });

  it("shows the opening value and the bridge when amounts show",
    async () => {
      const { container } = await show(["valuation"], "hr", false);
      await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
      expect(container.textContent).toContain("12,120.00");
      // The opening count is in the books as the demo opening (G2).
      expect(container.textContent).toContain("opening count, a demo " +
        "opening journal");
      expect(container.textContent).toContain("The two agree.");
    });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = await show(["items", "item-s1"], role, false);
      await screen.findByRole("heading", { level: 1, name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("PAP-A4");
    });
  }

  it("an amount field shows the mask, not the figure, while hidden", () => {
    for (const [hide, role] of [[true, "hr"], [false, "it"]] as const) {
      const { container } = render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <As role={role} hide={hide}>
              <AmountInput label="Cost" value="85.00" onChange={() => {}} />
            </As>
          </DemoProvider>
        </LocaleProvider>);
      const input = container.querySelector("input")!;
      expect(input.value).not.toContain("85");
      expect(input.readOnly).toBe(true);
      cleanup();
    }
  });
});
