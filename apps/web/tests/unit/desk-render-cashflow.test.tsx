import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { IDEA } from "../../src/desk/cashflow/model";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

/** A margin so high that every date reads short. */
const margin = { idea: IDEA, kind: "margin-set", ref: "margin",
  by: "emp-028", on: "2026-10-27", note: "",
  data: { fils: 90_000_000_000 } };

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

describe("the cash-flow forecast, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("shows three pay dates with need, cash, receipts and cover",
    async () => {
      show(["cashflow"]);
      await screen.findByRole("heading",
        { name: "Payroll cash-flow forecast" });
      const list = screen.getByRole("list",
        { name: "Payroll cash-flow forecast" });
      expect(within(list).getAllByRole("listitem").length).toBe(3);
      expect(list.textContent).toContain("Pay date: 30 October 2026");
      expect(list.textContent).toContain("Payroll file");
      expect(list.textContent).toContain("Cover after the file");
      expect(list.textContent).toContain("908,430.94");
      expect(screen.getByText("Cover looks sufficient")).toBeTruthy();
      expect(screen.getByText(/no offer of financing, lending or credit/))
        .toBeTruthy();
      expect(document.body.textContent).toContain("Demo adapter");
    });

  it("opens the arithmetic of a figure in the explain drawer",
    async () => {
      show(["cashflow"]);
      await screen.findByRole("heading",
        { name: "Payroll cash-flow forecast" });
      fireEvent.click(screen.getAllByRole("button",
        { name: "Why this figure: Cover after the file" })[1]!);
      const drawer = await screen.findByRole("dialog");
      expect(drawer.textContent).toContain("Less this payroll file");
      expect(drawer.textContent).toContain("Cash before the file");
      expect(drawer.textContent).toContain("As we read it");
    });

  it("alerts when cover is under the margin and books a Finance task",
    async () => {
      show(["cashflow"], "hr", { logs: [margin] });
      await screen.findByRole("heading",
        { name: "Payroll cash-flow forecast" });
      expect(screen.getAllByText(/Balance may fall short on /).length)
        .toBe(3);
      fireEvent.click(screen.getAllByRole("button",
        { name: "Book a Finance task" })[0]!);
      expect(await screen.findByText("Task booked for Finance."))
        .toBeTruthy();
      expect(screen.getAllByRole("button", { name: "Book a Finance task" })
        .length).toBe(2);
      expect(screen.getByText("Task booked for Finance")).toBeTruthy();
    });

  it("undoes the booking from the toast", async () => {
    show(["cashflow"], "hr", { logs: [margin] });
    await screen.findByRole("heading",
      { name: "Payroll cash-flow forecast" });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Book a Finance task" })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: /Undo/i }));
    expect(screen.getAllByRole("button", { name: "Book a Finance task" })
      .length).toBe(3);
  });

  it("saves the company's margin as a step", async () => {
    show(["cashflow"]);
    await screen.findByRole("heading",
      { name: "Payroll cash-flow forecast" });
    fireEvent.change(screen.getByLabelText("Alert margin in AED"),
      { target: { value: "900000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save margin" }));
    expect(await screen.findByText("Margin saved.")).toBeTruthy();
    expect((await screen.findAllByText(/Balance may fall short on /))
      .length).toBeGreaterThan(0);
  });

  it("refuses a margin that is not an amount", async () => {
    show(["cashflow"]);
    await screen.findByRole("heading",
      { name: "Payroll cash-flow forecast" });
    fireEvent.change(screen.getByLabelText("Alert margin in AED"),
      { target: { value: "lots" } });
    fireEvent.click(screen.getByRole("button", { name: "Save margin" }));
    expect((await screen.findByRole("alert")).textContent)
      .toContain("Type an amount in AED");
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["cashflow"], "hr", { hide: true });
    await screen.findByRole("heading",
      { name: "Payroll cash-flow forecast" });
    const list = screen.getByRole("list",
      { name: "Payroll cash-flow forecast" });
    expect(list.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["cashflow"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("is not available to an employee", async () => {
    show(["cashflow"], "employee");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["cashflow"]);
    expect(await screen.findByRole("heading",
      { name: "توقعات السيولة لصرف الرواتب" })).toBeTruthy();
    expect(screen.getAllByText("ملف الرواتب").length).toBeGreaterThan(0);
  });
});
