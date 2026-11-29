import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

describe("outsourced vendors, rendered", () => {
  afterEach(cleanup);

  it("shows both vendors, the short days and the proposal", async () => {
    show(["vendors"]);
    const list = await screen.findByRole("list", { name: "Vendors" });
    expect(within(list).getByText("At or above the agreed share"))
      .toBeTruthy();
    expect(within(list).getByText("Below the agreed share")).toBeTruthy();
    expect(list.textContent).toMatch(/3,528\.00/);
    expect(list.textContent).toMatch(/828 of 912 agreed hours/);
    expect(list.textContent).toMatch(/VND-GUARD-2026-10/);
  });

  it("masks the proposal when amounts are hidden", async () => {
    show(["vendors"], "hr", { hide: true });
    const list = await screen.findByRole("list", { name: "Vendors" });
    expect(list.textContent).not.toMatch(/3,528/);
    expect(list.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("proposes to finance as a task, then records the answer", async () => {
    show(["vendors"]);
    await screen.findByRole("list", { name: "Vendors" });
    fireEvent.click(screen.getByRole("button",
      { name: "Propose to finance" }));
    expect(await screen.findByText("Proposal sent to finance as a task."))
      .toBeTruthy();
    expect(screen.getByText("Waiting for finance")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Finance signed it off" }));
    expect(await screen.findByText("Finance's sign-off recorded."))
      .toBeTruthy();
    expect(screen.getByText("Signed off by finance")).toBeTruthy();
  });

  it("records today's check-in and moves the count", async () => {
    show(["vendors"]);
    await screen.findByRole("list", { name: "Vendors" });
    const people = screen.getAllByLabelText("People counted today")[1]!;
    const hours = screen.getAllByLabelText("Hours counted today")[1]!;
    fireEvent.change(people, { target: { value: "2" } });
    fireEvent.change(hours, { target: { value: "24" } });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Record today's check-in" })[1]!);
    expect(await screen.findByText("Today's check-in recorded."))
      .toBeTruthy();
    expect(await screen.findByText(/804 of 912 agreed hours/)).toBeTruthy();
  });

  it("is not available to the IT manager", async () => {
    show(["vendors"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
