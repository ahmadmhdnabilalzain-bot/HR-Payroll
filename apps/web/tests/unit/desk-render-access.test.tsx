import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { showDesk as show } from "../helpers/show";

describe("access review, rendered", () => {
  afterEach(cleanup);

  it("marks one system closed, then the rest, with a toast each", async () => {
    show(["access"]);
    const list = await screen.findByRole("list", { name: "Leavers" });
    expect(within(list).getByText("Late: access still open")).toBeTruthy();
    fireEvent.click(within(list).getByRole("button",
      { name: "Mark Remote access (VPN) closed" }));
    expect(await screen.findByText("Marked closed.")).toBeTruthy();
    fireEvent.click(within(list).getByRole("button",
      { name: "Mark all 6 closed" }));
    expect(await screen.findByText("6 marked closed.")).toBeTruthy();
    expect(within(list).getByText("All closed")).toBeTruthy();
  });

  it("books the review for IT as a task", async () => {
    show(["access"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Book the review for IT" }));
    expect(await screen.findByText("Review booked for IT.")).toBeTruthy();
    expect(screen.getByText("Review booked for IT")).toBeTruthy();
  });

  it("shows IT the systems without a link to an item", async () => {
    show(["access"], "it");
    const list = await screen.findByRole("list", { name: "Leavers" });
    expect(within(list).queryAllByRole("link").length).toBe(0);
    expect(within(list).getByText("James Whitfield")).toBeTruthy();
  });

  it("is not available to a line manager or an employee", async () => {
    show(["access"], "manager");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
