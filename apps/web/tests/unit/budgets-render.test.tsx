import { act, cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AmountInput } from "../../src/budgets/Bits";
import { BudgetsView } from "../../src/budgets/BudgetsView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
// The report reads the built ledger, a lazy chunk (as ledger-render).
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 90_000 };

/**
 * Every Budgets page, rendered. With Hide amounts on, no figure reads as
 * an amount; the IT manager, a manager and an employee get the "not
 * available" page and no figure at all. A finance seat sees no pay line.
 * Every page has a heading and something to read (no blank page).
 */
const PAGES: string[][] = [[], ["plan"], ["plan", "bud-s1"],
  ["plan", "nothing"], ["actual"], ["actual", "Finance"],
  ["actual", "Company"], ["actual", "reason", "Finance", "5010"],
  ["actual", "reason", "Finance", "6120"], ["approval"]];

async function show(rest: string[], role: Role, hide: boolean) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><BudgetsView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

/** A finance seat: the employee base role with the grant. */
function Seat(p: { children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "employee", meId: null,
      grants: ["finance_officer"], readOnly: false } as never);
    setReady(true);
  }, [dispatch]);
  return ready ? <>{p.children}</> : null;
}

afterEach(cleanup);

describe("Budgets pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = await show(rest, "hr", true);
      await screen.findByRole("heading", { level: 1 }, LONG);
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("lists the budgets as a table with the total at the end", async () => {
    const { container } = await show(["plan"], "hr", false);
    await screen.findByRole("heading", { level: 1 }, LONG);
    const table = container.querySelector("table")!;
    expect(table.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
    expect([...table.querySelectorAll("th[data-end]")]
      .map((h) => h.textContent)).toEqual(["Total"]);
    expect(container.querySelector("[data-state]")).toBeNull();
  });

  it("shows the seeded budget's amounts when they are not hidden",
    async () => {
      const { container } = await show(["plan", "bud-s1"], "hr", false);
      await screen.findByRole("heading", { level: 1 }, LONG);
      expect(container.textContent).toContain("Budget 2026, version 1");
      expect(findMoney(container.textContent ?? "").length)
        .toBeGreaterThan(0);
    });

  it("the report lays the budget against the ledger, with no figure " +
    "hidden away", async () => {
    const { container } = await show(["actual"], "hr", false);
    await screen.findByRole("heading", { level: 1,
      name: "Budget against actual" }, LONG);
    expect(container.textContent).toContain("Company total");
    expect(container.textContent).toContain("positive variance is " +
      "favourable");
    expect(container.textContent).toContain("Reason missing");
  });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = await show(["plan", "bud-s1"], role, false);
      await screen.findByRole("heading", { level: 1,
        name: "Not available" }, LONG);
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("Budget 2026");
    });
  }

  it("a finance seat sees the budget without any pay line or total",
    async () => {
      const { container } = render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <ToastProvider><Seat>
              <BudgetsView rest={["plan", "bud-s1"]} /></Seat>
            </ToastProvider>
          </DemoProvider>
        </LocaleProvider>);
      await screen.findByRole("heading", { level: 1 }, LONG);
      const text = container.textContent ?? "";
      expect(text).toContain("Pay accounts are left out");
      expect(text).not.toMatch(/5010 Salaries|5020 Housing|5210 Gratuity/);
      // the seeded Finance centre's pay is 360,000 a year: never shown
      expect(text).not.toContain("360,000");
    });

  it("an amount field shows the mask, not the figure, while hidden", () => {
    for (const [hide, role] of [[true, "hr"], [false, "it"]] as const) {
      const { container } = render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <As role={role} hide={hide}>
              <AmountInput label="Jan" value="3200.00"
                onChange={() => {}} /></As>
          </DemoProvider>
        </LocaleProvider>);
      const input = container.querySelector("input")!;
      expect(input.value).not.toContain("3200");
      expect(input.readOnly).toBe(true);
      cleanup();
    }
    const { container } = render(
      <LocaleProvider>
        <DemoProvider source={source}>
          <As role="hr">
            <AmountInput label="Jan" value="3200.00" onChange={() => {}} />
          </As>
        </DemoProvider>
      </LocaleProvider>);
    expect(container.querySelector("input")!.value).toBe("3200.00");
  });
});
