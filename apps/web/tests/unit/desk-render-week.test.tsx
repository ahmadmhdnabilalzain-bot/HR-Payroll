import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { showDesk as show } from "../helpers/show";

describe("my week, rendered", () => {
  afterEach(cleanup);

  it("shows the clocked days and sends the week with an undo", async () => {
    show(["week"], "employee");
    expect(await screen.findByRole("heading", { name: "My week" }))
      .toBeTruthy();
    const days = await screen.findByRole("table", { name: "Days" });
    expect(within(days).getAllByRole("row").length).toBe(8);
    fireEvent.click(screen.getByRole("button",
      { name: "Earlier week" }));
    expect(await screen.findByText(/42 h 30 min clocked over 5 days/))
      .toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Send this week to/ }));
    expect(await screen.findByText(/^Sent to /)).toBeTruthy();
    expect(screen.getByText(/^Sent \d+ October 2026/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Send this week to/ }))
      .toBeNull();
  });

  it("gives a line manager no team count below five people", async () => {
    show(["week"], "manager");
    const team = await screen.findByRole("region",
      { name: "Tasks across the team" });
    expect(team.textContent).toMatch(/Fewer than five people/);
  });

  it("gives HR the company's count", async () => {
    show(["week"], "hr");
    const team = await screen.findByRole("region",
      { name: "Tasks across the team" });
    expect(team.textContent).toMatch(/30/);
  });
});
