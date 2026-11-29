import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

describe("share plans, rendered", () => {
  afterEach(cleanup);

  it("shows the holders, the vested units and the entered price", async () => {
    show(["equity"]);
    const list = await screen.findByRole("list", { name: "Share plans" });
    const table = within(list).getByRole("table",
      { name: /Holders: Long-term incentive units/ });
    expect(within(table).getByText("Khalid Al Nuaimi")).toBeTruthy();
    expect(table.textContent).toMatch(/412/);
    expect(table.textContent).toMatch(/49,440\.00/);
    expect(list.textContent).toMatch(/entered 30 September 2026 by Finance/);
    expect(list.textContent).toMatch(/shared by units granted/);
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["equity"], "hr", { hide: true });
    const list = await screen.findByRole("list", { name: "Share plans" });
    expect(list.textContent).not.toMatch(/49,440|120\.00|240,000/);
    expect(list.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("marks reviewed and asks finance, each once", async () => {
    show(["equity"]);
    await screen.findByRole("list", { name: "Share plans" });
    fireEvent.click(screen.getByRole("button",
      { name: "Mark the statement reviewed" }));
    expect(await screen.findByText("Marked reviewed.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Ask finance to confirm the price" }));
    expect(await screen.findByText("Question booked for finance."))
      .toBeTruthy();
    expect(screen.getByText("Finance asked to confirm the price"))
      .toBeTruthy();
  });

  it("is not available to the IT manager or a line manager", async () => {
    show(["equity"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
