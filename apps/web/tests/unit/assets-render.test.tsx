import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AmountInput } from "../../src/assets/Bits";
import { AssetsView } from "../../src/assets/AssetsView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Every Fixed assets page, rendered. With Hide amounts on, no figure
 * reads as an amount; the IT manager, a manager and an employee get the
 * "not available" page and no figure at all. Every page has a heading
 * and something to read (no blank page).
 */
const PAGES: string[][] = [[], ["register"], ["new"], ["fa-s1"],
  ["fa-s2"], ["fa-s3"], ["fa-s4"], ["fa-s1", "edit"],
  ["fa-s1", "dispose"], ["categories"], ["run"], ["run", "run-9"],
  ["report"]];

function show(rest: string[], role: Role, hide: boolean) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><AssetsView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(cleanup);

describe("Fixed assets pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = show(rest, "hr", true);
      await screen.findByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(40);
      expect(findMoney(text)).toEqual([]);
      for (const i of container.querySelectorAll("input")) {
        expect(findMoney((i as HTMLInputElement).value)).toEqual([]);
      }
    });
  }

  it("lists the register as a table with cost and book value at the end",
    async () => {
      const { container } = show([], "hr", false);
      await screen.findByRole("heading", { level: 1 });
      const table = container.querySelector("table")!;
      expect(table.querySelectorAll("tbody tr").length).toBeGreaterThan(0);
      const heads = [...table.querySelectorAll("th[data-end]")]
        .map((h) => h.textContent);
      expect(heads).toEqual(["Cost", "Net book value"]);
      // The tag and the description are two cells, not one string.
      expect(table.querySelector("tbody td")?.textContent)
        .toMatch(/^FA-\d+$/);
      expect(container.querySelector("[data-state]")).toBeNull();
    });

  it("shows amounts when they are not hidden", async () => {
    const { container } = show(["fa-s3"], "hr", false);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain("92,000.00");
    expect(container.textContent).toContain("Straight line, monthly.");
  });

  it("states the method, the rounding rule and the opening balance",
    async () => {
      const { container } = show(["fa-s2"], "hr", false);
      await screen.findByRole("heading", { level: 1 });
      const t = container.textContent ?? "";
      expect(t).toContain("final-month remainder");
      expect(t).toContain("Opening balance");
      expect(t).toContain("9,227.40");
    });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = show(["fa-s3"], role, false);
      await screen.findByRole("heading", { level: 1, name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("Pool car");
    });
  }

  it("an amount field shows the mask, not the figure, while hidden", () => {
    for (const [hide, role] of [[true, "hr"], [false, "it"]] as const) {
      const { container } = render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <As role={role} hide={hide}>
              <AmountInput label="Cost" value="3200.00" onChange={() => {}} />
            </As>
          </DemoProvider>
        </LocaleProvider>);
      const input = container.querySelector("input")!;
      expect(input.value).not.toContain("3200");
      expect(input.readOnly).toBe(true);
      cleanup();
    }
  });
});
