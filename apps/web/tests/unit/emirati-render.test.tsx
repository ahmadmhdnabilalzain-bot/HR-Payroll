import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { IntelView } from "../../src/intel/workforce/IntelView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";

/**
 * The Emiratisation pages, rendered (LEDGER 24bt): HR and the General
 * manager read them; every other seat gets the not-available page and
 * no figure; no page says a company complies; the pension page keeps
 * the UAE-national pension as Not computed; with Hide amounts on no
 * amount reads as one.
 */
const PAGES = ["emiratisation", "emirati-records", "nafis", "pension"];

function show(page: string, role: Role, hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><IntelView rest={[page]} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(cleanup);

describe("Emiratisation pages", () => {
  for (const page of PAGES) {
    for (const role of ["hr", "gm"] as const) {
      it(`/${page} reads for ${role} and claims no compliance`,
        async () => {
          const { container } = show(page, role);
          await screen.findByRole("heading", { level: 1 });
          const text = container.textContent ?? "";
          expect(text.length).toBeGreaterThan(120);
          expect(text).not.toMatch(
            /\b(complies|compliant|in compliance|lawful|approved)\b/i);
          expect(text).not.toMatch(/keka/i);
        });
    }

    for (const role of ["it", "manager", "employee"] as const) {
      it(`/${page} is not available to ${role}, with no figure`,
        async () => {
          const { container } = show(page, role);
          await screen.findByRole("heading", { level: 1,
            name: "Not available" });
          expect(findMoney(container.textContent ?? "")).toEqual([]);
        });
    }
  }

  it("hides every amount on the share page with Hide amounts on",
    async () => {
      const { container } = show("emiratisation", "hr", true);
      await screen.findByRole("heading", { level: 1 });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
    });

  it("keeps the UAE-national pension as Not computed", async () => {
    const { container } = show("pension", "hr");
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain("Not computed");
  });
});
