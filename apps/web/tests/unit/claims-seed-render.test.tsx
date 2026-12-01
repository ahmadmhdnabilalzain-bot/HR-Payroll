import { act, cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hrefOf } from "../../src/demo/route";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { LedgerView } from "../../src/ledger/LedgerView";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The seeded claims on screen: the "Claims to the ledger" card on
 * Expense accounts (posted, waiting, declined, each on its own account),
 * the journal from before the demo on Journals, and booking the waiting
 * claim. Hide amounts masks every amount on the card.
 */
beforeEach(() => { try { sessionStorage.clear(); } catch { /* none */ } });
afterEach(cleanup);

const show = (rest: string[], role: "hr" | "gm" | "it" = "hr",
  hide = false) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} hide={hide}>
          <LedgerView rest={rest} />
        </As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

const card = async (): Promise<HTMLElement> =>
  screen.findByRole("region", { name: "Claims to the ledger" });
const claimRow = (c: HTMLElement, ref: string): HTMLElement =>
  within(c).getByText(ref).closest("tr")!;

describe("claims to the ledger", () => {
  it("shows posted, waiting and declined on three accounts", async () => {
    await show(["expense-map"]);
    const c = await card();
    expect(within(c).getByText(/3 categories on 3 accounts/)).toBeTruthy();
    const one = claimRow(c, "CLM-S1");
    expect(within(one).getByText("6510 Entertainment (non-staff)"))
      .toBeTruthy();
    expect(within(one).getByText("Posted and repaid before the demo"))
      .toBeTruthy();
    expect(within(one).getByRole("link", { name: "Open the journal" })
      .getAttribute("href")).toBe(hrefOf("ledger", "journals",
      "before:claim:clm-s1"));
    expect(within(claimRow(c, "CLM-S3")).getByText("6670 Office supplies"))
      .toBeTruthy();
    const two = claimRow(c, "CLM-S2");
    expect(within(two).getByText("6630 Local transport and taxis"))
      .toBeTruthy();
    expect(within(two).getByText("Signed off, waiting to be booked"))
      .toBeTruthy();
    const three = claimRow(c, "CLM-S3");
    expect(within(three).getByText(/^Declined: /)).toBeTruthy();
    // A declined claim has no journal link; the only link on the row is
    // the claimant's name, which goes to the person record.
    expect(within(three).queryByRole("link", { name: "Open the journal" }))
      .toBeNull();
    const links = within(three).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe(hrefOf("people", "emp-020"));
    expect(c.textContent).toMatch(/486\.00/);
  });

  it("books the waiting claim with one click", async () => {
    await show(["expense-map"]);
    const c = await card();
    fireEvent.click(within(c).getByRole("button",
      { name: "Book to the ledger: CLM-S2" }));
    const two = claimRow(await card(), "CLM-S2");
    expect(within(two).getByText("Posted to the ledger")).toBeTruthy();
    expect(within(two).getByRole("link", { name: "Open the journal" })
      .getAttribute("href")).toBe(hrefOf("ledger", "journals",
      "auto:claim:seed:clm-s2"));
    expect(within(two).queryByRole("button")).toBeNull();
  });

  it("hides every amount when amounts are hidden", async () => {
    await show(["expense-map"], "hr", true);
    const c = await card();
    expect(c.textContent).not.toMatch(/486\.00|185\.00|239\.00/);
  });

  it("lists the journal from before the demo and opens it", async () => {
    await show(["journals"]);
    const before = await screen.findByRole("region",
      { name: "Posted before the demo" });
    expect(within(before).getByRole("link", { name: "EXB-0001" })
      .getAttribute("href")).toBe(hrefOf("ledger", "journals",
      "before:claim:clm-s1"));
    // The demo's own list holds the demo opening journals only (G2).
    expect(screen.getAllByText("Demo opening journals").length)
      .toBeGreaterThan(0);
    cleanup();
    await show(["journals", "before:claim:clm-s1"]);
    expect(await screen.findByText("Posted before the demo, not in its " +
      "totals")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reverse this journal" }))
      .toBeNull();
  });
});
