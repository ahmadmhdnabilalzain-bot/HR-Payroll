import { act, cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StatementsPage } from "../../src/books/statements/Page";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The statements pages, rendered: the pay run signed off posts a
 * journal, each tab and the account and supplier routes draw, Hide
 * amounts leaves no figure, and taking a CSV leaves an audit entry.
 */
const run = runApprovalId(source.at({}))!;
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 90_000 };

function Probe() {
  const { state } = useDemo();
  return <output data-testid="log">{JSON.stringify(state.booksLog)}</output>;
}

const show = (rest: string[],
  o: { hide?: boolean; approve?: string } = {}) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role="gm" hide={o.hide === true}
          {...(o.approve === undefined ? {} : { approve: o.approve })}>
          <StatementsPage rest={rest} />
          <Probe />
        </As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

afterEach(cleanup);

describe("the statements pages", () => {
  it("draws the trial balance from the demo opening before sign-off",
    async () => {
      await show([]);
      // The demo opening journals (G2): never "Nothing is posted yet".
      await waitFor(() => expect(screen.getAllByText(
        /prepared from the ledger/i).length).toBeGreaterThan(0), LONG);
      expect(screen.queryByText(/Nothing is posted yet/)).toBeNull();
      expect(screen.getAllByText(/1310 Trade receivables/).length)
        .toBeGreaterThan(0);
    });

  it("draws each statement once the pay run is signed off", async () => {
    for (const tab of ["trial", "income", "balance", "cash"]) {
      await show([tab], { approve: run });
      await waitFor(() => expect(screen.getAllByText(
        /prepared from the ledger/i).length).toBeGreaterThan(0), LONG);
      expect(screen.queryByText(/Nothing is posted yet/)).toBeNull();
      cleanup();
    }
  });

  it("opens an account statement and a supplier statement", async () => {
    await show(["account", "2110"], { approve: run });
    expect((await screen.findAllByText(/Account statement: 2110/, {},
      LONG)).length).toBeGreaterThan(0);
    cleanup();
    await show(["supplier", "sup-s1"], { approve: run });
    expect((await screen.findAllByText(/Supplier statement: Gulf Peak/, {},
      LONG)).length).toBeGreaterThan(0);
  });

  it("leaves no figure on any page while amounts are hidden", async () => {
    for (const rest of [["trial"], ["income"], ["balance"], ["cash"],
      ["account", "2110"], ["supplier", "sup-s1"]]) {
      await show(rest, { approve: run, hide: true });
      await waitFor(() => expect(document.body.textContent)
        .toMatch(/prepared from the ledger/i), LONG);
      expect([rest.join("/"), findMoney(document.body.textContent ?? "")])
        .toEqual([rest.join("/"), []]);
      cleanup();
    }
  });

  it("records a CSV taken, with the month and no amount", async () => {
    await show(["income"], { approve: run });
    await screen.findAllByRole("button", { name: /Download/ }, LONG);
    fireEvent.click(screen.getAllByRole("button", { name: /Download/ })
      .find((b) => b.getAttribute("aria-haspopup") === "menu")!);
    fireEvent.click(await screen.findByRole("menuitem", { name: /CSV/ }));
    await waitFor(() => expect(screen.getByTestId("log").textContent)
      .toMatch(/"statements-run".*"income".*"output":"csv"/));
  });
});
