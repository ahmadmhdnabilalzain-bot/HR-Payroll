import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { IDEA } from "../../src/desk/hiroi/model";
import { showDesk as show } from "../helpers/show";

const rev = { idea: IDEA, kind: "hiroi-revenue", ref: "dept-corp",
  by: "emp-028", on: "2026-10-27", note: "", data: { fils: 600_000_000 } };

describe("hiring return, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("shows cost per head, no revenue, and says the adapter is a demo",
    async () => {
      show(["hiroi"]);
      const t = await screen.findByRole("table",
        { name: "Cost and revenue by department" });
      expect(within(t).getAllByRole("row").length).toBe(10);
      expect(t.textContent).toContain("Not given");
      expect(screen.getByText(/Demo adapter: sample data/)).toBeTruthy();
      const req = screen.getByRole("table",
        { name: "Payback estimate by open requisition" });
      expect(req.textContent).toMatch(/Not computed: no revenue given/);
    });

  it("takes a revenue figure and shows the estimate and its arithmetic",
    async () => {
      show(["hiroi"]);
      await screen.findByRole("table",
        { name: "Cost and revenue by department" });
      fireEvent.change(screen.getByLabelText("Department"),
        { target: { value: "dept-corp" } });
      fireEvent.change(screen.getByLabelText(
        "Revenue over the last twelve months, in dirhams"),
      { target: { value: "6000000" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Save the revenue figure" }));
      expect(await screen.findByText("Revenue figure saved.")).toBeTruthy();
      const req = screen.getByRole("table",
        { name: "Payback estimate by open requisition" });
      expect(req.textContent).toMatch(/Estimate: \d+\.\d months/);
      fireEvent.click(within(req).getByRole("button",
        { name: /Why this figure/ }));
      const drawer = await screen.findByRole("dialog");
      expect(drawer.textContent).toMatch(/not attributed to any person/i);
      expect(drawer.textContent).toMatch(/months to pay back/);
    });

  it("masks every amount when amounts are hidden", async () => {
    show(["hiroi"], "hr", { hide: true, logs: [rev] });
    await screen.findByRole("table",
      { name: "Cost and revenue by department" });
    expect(document.body.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["hiroi"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["hiroi"]);
    expect(await screen.findByRole("heading",
      { name: "عائد التوظيف والإيراد لكل موظف" })).toBeTruthy();
    expect(screen.getByText(/محوّل تجريبي/)).toBeTruthy();
  });
});
