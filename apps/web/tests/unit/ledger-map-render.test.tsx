import { act, cleanup, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { fils } from "@payroll/engine";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ClaimAccount } from "../../src/ledger/ClaimAccount";
import { LedgerView } from "../../src/ledger/LedgerView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";

// jsdom has no <dialog> methods: the decline sheet opens with an attribute.
const dialogProto = HTMLDialogElement.prototype;
dialogProto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
dialogProto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

/**
 * The Expense accounts screen, rendered: one row per category with the
 * design-choice label, a change goes to a second person, and only then
 * does the row move. The demo keeps its story in sessionStorage, so each
 * test starts from a clean tab.
 */
beforeEach(() => { try { sessionStorage.clear(); } catch { /* none */ } });
afterEach(cleanup);

/** A button that signs in as the General manager, mid test. */
function ToGm() {
  const { dispatch } = useDemo();
  return (
    <button type="button" onClick={() => dispatch({ type: "sign-in",
      role: "gm", meId: null, seatGrants: [], readOnly: false } as never)}>
      as gm</button>
  );
}

const show = (node: React.ReactNode, role: "hr" | "gm" | "it" |
  "employee" = "hr", hide = false) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} hide={hide}>
          <ToGm />
          {node}
        </As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

const page = <LedgerView rest={["expense-map"]} />;
const row = (name: string): HTMLElement =>
  screen.getByRole("rowheader", { name: new RegExp(name) })
    .closest("tr")!;

describe("the Expense accounts screen", () => {
  it("lists the 23 categories with their account and design label",
    async () => {
      await show(page);
      expect(await screen.findByRole("heading", { name: "Expense accounts" }))
        .toBeTruthy();
      expect(screen.getAllByRole("rowheader")).toHaveLength(23);
      expect(within(row("Meals")).getByText("6640 Meals and subsistence"))
        .toBeTruthy();
      expect(within(row("Flights")).getByText("6610 Business travel, " +
        "flights")).toBeTruthy();
      expect(screen.getAllByText("Design choice, confirm with the " +
        "accountant")).toHaveLength(23);
      // Every receipt category starts on Not decided; mileage and per
      // diem carry no VAT line.
      expect(within(row("Meals")).getByText("Not decided")).toBeTruthy();
      expect(within(row("Mileage")).getByText("No VAT line")).toBeTruthy();
      expect(within(row("Per diem")).getByText("No VAT line")).toBeTruthy();
      expect(screen.getAllByText("Not decided")).toHaveLength(21);
      expect(screen.getByText(/Confirm every VAT code with the accountant/))
        .toBeTruthy();
    });

  it("links three categories to a Decision 17 case to check", async () => {
    await show(page);
    await screen.findByRole("heading", { name: "Expense accounts" });
    expect(screen.getAllByText(/Check against FTA Decision 17 case/))
      .toHaveLength(3);
  });

  it("sends a change to a second person, who signs it off", async () => {
    await show(page);
    fireEvent.click(await screen.findByRole("button",
      { name: "Change: Meals" }));
    fireEvent.change(screen.getByLabelText("Ledger account"),
      { target: { value: "6620" } });
    const send = screen.getByRole("button", { name: "Send for sign-off" });
    expect((send as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Why it changes"),
      { target: { value: "Our accountant books meals with hotels" } });
    expect((send as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(send);
    // Waiting: the row has not moved, and the asker cannot sign it off.
    expect(await screen.findByText("Change waiting for sign-off"))
      .toBeTruthy();
    expect(within(row("Meals")).getByText("6640 Meals and subsistence"))
      .toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
    // The General manager signs it off, and the row moves.
    fireEvent.click(screen.getByRole("button", { name: "as gm" }));
    fireEvent.click(await screen.findByRole("button", { name: "Sign off" }));
    await waitFor(() => expect(within(row("Meals"))
      .getByText("6620 Business travel, hotels")).toBeTruthy());
    expect(within(row("Meals")).getByText("Changed by the company"))
      .toBeTruthy();
    expect(within(row("Meals")).getByText("The company's choice"))
      .toBeTruthy();
    expect(screen.getByText(/Signed off by/)).toBeTruthy();
  });

  it("lets the General manager decline with a reason, and nothing moves",
    async () => {
      await show(page);
      fireEvent.click(await screen.findByRole("button",
        { name: "Change: Taxi and local transport" }));
      fireEvent.change(screen.getByLabelText("Ledger account"),
        { target: { value: "6610" } });
      fireEvent.change(screen.getByLabelText("Why it changes"),
        { target: { value: "Try it" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Send for sign-off" }));
      await screen.findByText("Change waiting for sign-off");
      fireEvent.click(screen.getByRole("button", { name: "as gm" }));
      fireEvent.click(await screen.findByRole("button",
        { name: "Decline" }));
      fireEvent.change(screen.getByLabelText("Reason"),
        { target: { value: "Not now" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Decline the change" }));
      expect(await screen.findByText(/Declined by .* Not now/)).toBeTruthy();
      expect(within(row("Taxi")).getByText("6630 Local transport and taxis"))
        .toBeTruthy();
    });

  it("changes the account for a category with no entry", async () => {
    await show(page);
    await screen.findByRole("heading", { name: "Expense accounts" });
    // No claim of the untouched demo uses a category the map lacks.
    expect(screen.getByText("Every category in use has an entry."))
      .toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Change" }));
    expect(screen.getByRole("form", { name: /Change for/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("form", { name: /Change for/ })).toBeNull();
  });

  it("shows no figure and no pay account in the choices", async () => {
    await show(page, "hr", true);
    fireEvent.click(await screen.findByRole("button",
      { name: "Change: Meals" }));
    const options = within(screen.getByLabelText("Ledger account"))
      .getAllByRole("option").map((o) => o.textContent ?? "");
    for (const pay of ["5010", "5230", "2130", "1415"]) {
      expect(options.some((o) => o.startsWith(pay)), pay).toBe(false);
    }
    expect(options).toContain("6640 Meals and subsistence");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("keeps the IT manager and employees outside", async () => {
    for (const role of ["it", "employee"] as const) {
      await show(page, role);
      await waitFor(() => expect(screen.queryByText("Expense accounts"))
        .toBeNull());
      cleanup();
    }
  });
});

describe("the account on a claim's page", () => {
  const card = (hide: boolean, role: "hr" | "gm" | "it" = "gm") => show(
    <ClaimAccount claimId="claim:x" label="Client lunch"
      vat={fils(2024n)} signedOff={false} />, role, hide);

  it("names the category, the account and the held VAT", async () => {
    await card(false);
    expect(await screen.findByText("Client entertainment")).toBeTruthy();
    expect(screen.getByText("6510 Entertainment (non-staff)")).toBeTruthy();
    expect(screen.getByText("Not decided")).toBeTruthy();
    expect(screen.getByText(/Held in the pending VAT account/)).toBeTruthy();
    expect(screen.getByText(/Confirm it with the accountant/)).toBeTruthy();
    expect(screen.getByText("Posts when the claim is signed off."))
      .toBeTruthy();
  });

  it("masks the VAT amount when amounts are hidden", async () => {
    await card(true);
    await screen.findByText("Client entertainment");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("shows nothing to the IT manager", async () => {
    await card(false, "it");
    await waitFor(() => expect(document.body.textContent).not
      .toMatch(/Client entertainment/));
  });
});
