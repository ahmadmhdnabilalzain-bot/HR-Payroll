import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

describe("fuel card fills, rendered", () => {
  afterEach(cleanup);

  it("lists the two fills to look at and the whole month", async () => {
    show(["fuel"]);
    const list = await screen.findByRole("list", { name: "To look at" });
    expect(within(list).getAllByRole("listitem").length).toBeGreaterThan(1);
    expect(list.textContent).toMatch(/No driver on record for the car/);
    expect(list.textContent).toMatch(/second fill within two days/);
    const table = screen.getByRole("table", { name: "All fills" });
    expect(within(table).getAllByRole("row").length).toBe(13);
    expect(screen.getByText("6 of 6")).toBeTruthy();
  });

  it("marks one fine and asks about the other, as a task", async () => {
    show(["fuel"]);
    await screen.findByRole("list", { name: "To look at" });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Looked, it is fine" })[1]!);
    expect(await screen.findByText("Marked fine.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ask HR to check" }));
    expect(await screen.findByText("Question sent as a task.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ask HR to check" }))
      .toBeNull();
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["fuel"], "hr", { hide: true });
    const table = await screen.findByRole("table", { name: "All fills" });
    expect(table.textContent).not.toMatch(/\d{2,3}\.\d{2}/);
    expect(table.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["fuel"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
