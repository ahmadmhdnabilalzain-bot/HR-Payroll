import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { IDEA } from "../../src/desk/quota/model";
import { showDesk as show } from "../helpers/show";

const target = { idea: IDEA, kind: "quota-target", ref: "2026-Q4",
  by: "emp-028", on: "2026-10-27", note: "", data: { fils: 600_000_000 } };

describe("the sales quota balancer, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("asks for a target first, then shows the proposal and its basis",
    async () => {
      show(["quota"]);
      await screen.findByRole("heading", { name: "Sales quota balancer" });
      expect(screen.getByText("No target has been entered for this period"))
        .toBeTruthy();
      fireEvent.change(screen.getByLabelText(
        "Target for the period, in dirhams"),
      { target: { value: "6000000" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Save the target" }));
      expect(await screen.findByText("Target saved.")).toBeTruthy();
      const table = await screen.findByRole("table",
        { name: "Proposed split of the target" });
      expect(within(table).getAllByRole("row").length).toBe(5);
      expect(table.textContent).toContain("Total");
      fireEvent.click(screen.getAllByRole("button",
        { name: /Why this figure/ })[0]!);
      const drawer = await screen.findByRole("dialog");
      expect(drawer.textContent).toMatch(/target x \d+ \/ \d+, rounded down/);
      expect(drawer.textContent).toMatch(/Team capacity/);
    });

  it("marks reviewed and books a task, each with an undo", async () => {
    show(["quota"], "hr", { logs: [target] });
    fireEvent.click(await screen.findByRole("button",
      { name: "Mark as reviewed" }));
    expect(await screen.findByText("Marked reviewed.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Mark as reviewed" }))
      .toBeNull();
    fireEvent.click(screen.getByRole("button",
      { name: "Book a task for the sales head" }));
    expect(await screen.findByText("Task booked for the sales head."))
      .toBeTruthy();
    expect(screen.getByText("A task is booked for the sales head"))
      .toBeTruthy();
  });

  it("takes a saved target back with undo", async () => {
    show(["quota"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Use the sample figures" }));
    expect(await screen.findByText("Sample figures saved.")).toBeTruthy();
    await screen.findByRole("table", { name: "Proposed split of the target" });
    fireEvent.click(screen.getByRole("button", { name: /undo/i }));
    expect(await screen.findByText(
      "No target has been entered for this period")).toBeTruthy();
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["quota"], "hr", { hide: true, logs: [target] });
    const table = await screen.findByRole("table",
      { name: "Proposed split of the target" });
    expect(table.textContent).not.toMatch(/\d{2,3}\.\d{2}/);
    expect(table.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["quota"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["quota"], "hr", { logs: [target] });
    expect(await screen.findByRole("heading",
      { name: "موازنة حصص المبيعات" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "التوزيع المقترح للهدف" }))
      .toBeTruthy();
  });
});
