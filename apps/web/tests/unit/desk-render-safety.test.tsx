import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { showDesk as show } from "../helpers/show";

describe("short trainings, rendered", () => {
  afterEach(cleanup);

  it("lets a person read and confirm, with an undo toast", async () => {
    show(["safety"], "employee");
    const list = await screen.findByRole("list", { name: "Trainings" });
    expect(within(list).getAllByRole("button",
      { name: "I have read this" }).length).toBe(4);
    fireEvent.click(within(list).getAllByRole("button",
      { name: "I have read this" })[0]!);
    expect(await screen.findByText("Confirmed. Thank you.")).toBeTruthy();
    expect(within(list).getAllByRole("button",
      { name: "I have read this" }).length).toBe(3);
    expect(screen.getByText("You have confirmed").closest("dt")
      ?.nextElementSibling?.textContent).toBe("1 of 4");
  });

  it("shows HR counts by department and who has not confirmed",
    async () => {
      show(["safety", "lifting"], "hr");
      expect(await screen.findByRole("heading",
        { name: "Lifting and carrying" })).toBeTruthy();
      expect(screen.getByText("Executive office")
        .parentElement?.textContent).toMatch(/0 of 2/);
      expect(screen.getByText(/Not yet confirmed: /)).toBeTruthy();
    });

  it("gives a small team's manager no count and no names", async () => {
    show(["safety"], "manager");
    const list = await screen.findByRole("list", { name: "Trainings" });
    expect(list.textContent).toMatch(/Fewer than five people: count not/);
    expect(list.textContent).not.toMatch(/Not yet confirmed/);
  });

  it("shows the IT manager the text with no link to an item", async () => {
    show(["safety"], "it");
    const list = await screen.findByRole("list", { name: "Trainings" });
    expect(within(list).queryAllByRole("link").length).toBe(0);
  });
});
