import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { TaxView } from "../../src/taxreturns/TaxView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 120_000 });

/**
 * Both tax returns, rendered: the key figures are tiles (not a bare
 * definition list), the boxes and lines are real tables whose money
 * columns are end-aligned, a status is a dot and a word, and Hide
 * amounts leaves no figure on either page.
 */
const show = (rest: string[], hide = false) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role="hr" hide={hide}><TaxView rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

afterEach(cleanup);

describe("the tax returns", () => {
  for (const rest of [["vat"], ["ct"]]) {
    it(`/${rest[0]} is tiles and a table, money at the end`, async () => {
      await show(rest);
      await screen.findByRole("heading", { level: 1 }, { timeout: 90_000 });
      expect(document.querySelector("dl")).toBeNull();
      const table = document.querySelector("table")!;
      expect(table).not.toBeNull();
      const ends = [...table.querySelectorAll("th[data-end]")];
      expect(ends.length).toBeGreaterThan(0);
      expect(table.querySelectorAll("tbody td[data-end]").length)
        .toBeGreaterThan(0);
      expect(table.querySelector("tbody tr[data-box], tbody tr[data-line]"))
        .not.toBeNull();
      expect(table.querySelector("tbody th[scope=row]")).not.toBeNull();
    });

    it(`/${rest[0]} leaves no figure while amounts are hidden`,
      async () => {
        await show(rest, true);
        await screen.findByRole("heading", { level: 1 },
          { timeout: 90_000 });
        expect(findMoney(document.body.textContent ?? "")).toEqual([]);
      });
  }
});
