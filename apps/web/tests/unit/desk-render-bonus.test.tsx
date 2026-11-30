import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { MONEY_MASK } from "../../src/ui/mask";
import { showDesk as show } from "../helpers/show";

describe("bonus pool drafts, rendered", () => {
  afterEach(cleanup);

  it("saves a draft, compares it, and sends it for sign-off", async () => {
    show(["bonus"]);
    fireEvent.change(await screen.findByLabelText("Name of the draft"),
      { target: { value: "Equal" } });
    fireEvent.click(screen.getByRole("button", { name: "Save the draft" }));
    expect(await screen.findByText("Draft saved.")).toBeTruthy();
    const table = screen.getByRole("table", { name: "Drafts side by side" });
    expect(within(table).getAllByRole("row").length).toBe(3);
    expect(table.textContent).toMatch(/400,000\.00/);
    fireEvent.click(screen.getByRole("button",
      { name: "Send for sign-off" }));
    expect(await screen.findByText("Sent for sign-off, as a task."))
      .toBeTruthy();
    expect(screen.getByText(/Waiting for Khalid Al Nuaimi/)).toBeTruthy();
  });

  it("lets the General manager sign off what HR sent, not their own",
    async () => {
      show(["bonus"], "gm");
      fireEvent.change(await screen.findByLabelText("Name of the draft"),
        { target: { value: "Mine" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Save the draft" }));
      fireEvent.click(await screen.findByRole("button",
        { name: "Send for sign-off" }));
      expect(await screen.findByText(/Waiting for Fatima Al Ketbi/))
        .toBeTruthy();
      expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
    });

  it("asks for a name before it saves", async () => {
    show(["bonus"]);
    const btn = await screen.findByRole("button",
      { name: "Save the draft" });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["bonus"], "hr", { hide: true });
    const table = await screen.findByRole("table",
      { name: "Drafts side by side" });
    expect(table.textContent).not.toMatch(/400,000|13,333/);
    expect(table.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("shows the mask, not the pool, in the pool input when hidden",
    async () => {
      show(["bonus"], "hr", { hide: true });
      const input = await screen.findByLabelText("Pool to test, in dirhams");
      expect((input as HTMLInputElement).value).toBe(MONEY_MASK);
      expect((input as HTMLInputElement).readOnly).toBe(true);
    });

  it("is not available to the IT manager or a line manager", async () => {
    show(["bonus"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
