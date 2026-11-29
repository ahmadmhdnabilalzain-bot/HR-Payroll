import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AmountInput } from "../../src/payables/Bits";
import { PayablesView } from "../../src/payables/PayablesView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Every Payables page, rendered. With Hide amounts on, no figure reads
 * as an amount; the IT manager, a manager and an employee get the
 * "not available" page and no figure at all. Every page has a heading
 * and something to read (no blank page).
 */
const PAGES: string[][] = [[], ["suppliers"], ["suppliers", "new"],
  ["suppliers", "sup-s1"], ["bills"], ["bills", "new"],
  ["bills", "bill-s1"], ["bills", "bill-s4"], ["bills", "bill-s5"],
  ["bills", "bill-s6"], ["payments"], ["payments", "new", "bill-s4"],
  ["payments", "batch-s1"], ["payments", "batch-s2"], ["statement"]];

function show(rest: string[], role: Role, hide: boolean) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><PayablesView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(cleanup);

describe("Payables pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = show(rest, "hr", true);
      await screen.findByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("shows amounts when they are not hidden", async () => {
    const { container } = show(["bills", "bill-s1"], "hr", false);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain("3,360.00");
  });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = show(["bills", "bill-s1"], role, false);
      await screen.findByRole("heading", { level: 1, name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("GP-2026-0388");
    });
  }

  it("an amount field shows the mask, not the figure, while hidden", () => {
    for (const [hide, role] of [[true, "hr"], [false, "it"]] as const) {
      const { container } = render(
        <LocaleProvider>
          <DemoProvider source={source}>
            <As role={role} hide={hide}>
              <AmountInput label="Net" value="3200.00" onChange={() => {}} />
            </As>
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
            <AmountInput label="Net" value="3200.00" onChange={() => {}} />
          </As>
        </DemoProvider>
      </LocaleProvider>);
    expect(container.querySelector("input")!.value).toBe("3200.00");
  });
});
