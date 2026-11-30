import { act, cleanup, render, screen, waitFor }
  from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { LedgerView } from "../../src/ledger/LedgerView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The ledger's pages, rendered: the run signed off makes a journal,
 * the trial balance says it balances, Hide amounts leaves no figure,
 * and the IT manager and employees see nothing of it.
 */
const run = runApprovalId(source.at({}))!;

// The payroll chunk (the engine runs ten months) loads once, slowly.
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 90_000 };

/** Awaited inside `act`: the pages suspend on the payroll chunk. */
const show = (rest: string[], o: { role?: "hr" | "gm" | "it" | "employee";
  hide?: boolean; approve?: string } = {}) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={o.role ?? "gm"} hide={o.hide === true}
          {...(o.approve === undefined ? {} : { approve: o.approve })}>
          <LedgerView rest={rest} />
        </As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

afterEach(cleanup);

describe("the ledger pages", () => {
  it("shows the payroll journal once the General manager signs off",
    async () => {
      await show(["journals"], { approve: run });
      expect(await screen.findByText("PR-0001", {}, LONG)).toBeTruthy();
      expect(screen.getAllByText("Pay run signed off").length)
        .toBeGreaterThan(0);
    });

  it("says nothing is posted, and what waits, before anyone acts",
    async () => {
      await show(["journals"]);
      expect(await screen.findByText(/Nothing is posted yet/, {}, LONG))
        .toBeTruthy();
      expect(screen.getAllByText(/Waits for the General manager/).length)
        .toBeGreaterThan(0);
      expect(screen.queryByText("PR-0001")).toBeNull();
    });

  it("makes the trial balance say that debits equal credits", async () => {
    await show(["trial"], { approve: run });
    expect(await screen.findByText("Debits equal credits, exactly", {},
      LONG))
      .toBeTruthy();
    expect(screen.getAllByText(/5010 Salaries/).length).toBeGreaterThan(0);
  });

  it("gives the trial balance figures a dotted working to open",
    async () => {
      await show(["trial"], { approve: run });
      await screen.findByText("Debits equal credits, exactly", {}, LONG);
      const triggers = document.querySelectorAll("[data-explain-src^=" +
        "\"ledger-trial:\"]");
      // The hero, the two totals and each account's debit or credit.
      expect(triggers.length).toBeGreaterThan(3);
      expect(document.querySelector("[data-explain-src=" +
        "\"ledger-trial:debit\"]")).not.toBeNull();
    });

  it("opens a journal and an account from their routes", async () => {
    await show(["journals", "auto:pay-run:2026-10"],
      { approve: run });
    expect((await screen.findAllByText("Journal PR-0001", {}, LONG))
      .length).toBeGreaterThan(0);
    cleanup();
    await show(["accounts", "2110"], { approve: run });
    expect((await screen.findAllByText(/2110 Salaries payable/, {},
      LONG)).length)
      .toBeGreaterThan(0);
  });

  it("lists the chart with the payroll accounts marked", async () => {
    await show(["accounts"]);
    expect((await screen.findAllByText("Payroll account", {}, LONG)).length)
      .toBeGreaterThan(1);
  });

  it("shows the posting matrix with every event and where it stands",
    async () => {
      await show(["matrix"]);
      expect(await screen.findByText("Pay run signed off", {}, LONG))
        .toBeTruthy();
      expect(screen.getByText("Expense claim signed off")).toBeTruthy();
      expect(screen.getAllByText(/pay-run v1/).length).toBeGreaterThan(0);
    });

  it("leaves no figure on any page while amounts are hidden", async () => {
    for (const rest of [["journals"], ["trial"], ["journals",
      "auto:pay-run:2026-10"], ["accounts", "2110"]]) {
      await show(rest, { approve: run, hide: true });
      await waitFor(() => expect(document.body.textContent)
        .toMatch(/PR-0001|Trial balance|2110/), LONG);
      expect([rest.join("/"), findMoney(document.body.textContent ?? "")])
        .toEqual([rest.join("/"), []]);
      cleanup();
    }
  });

  it("keeps the IT manager and employees outside", async () => {
    for (const role of ["it", "employee"] as const) {
      await show(["journals"], { role });
      await waitFor(() => expect(screen.queryByText("Journals"))
        .toBeNull());
      cleanup();
    }
  });
});
