import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { IDEA } from "../../src/desk/remit/model";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

const mine = (by: string, ref: string, value: number) => ({ idea: IDEA,
  kind: "split-add", ref, by, on: "2026-10-27", note: "Mother",
  data: { mode: "fixed", value, cur: "INR" } });

const fill = (label: string, value: string): void => {
  fireEvent.change(screen.getByLabelText(/Beneficiary label/),
    { target: { value: label } });
  fireEvent.change(screen.getByLabelText("Amount in AED"),
    { target: { value } });
};

describe("the remittance split, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("states the counsel position and that it is a demo adapter",
    async () => {
      show(["remit"], "employee");
      await screen.findByRole("heading", { name: "Remittance split" });
      const text = document.body.textContent ?? "";
      expect(text).toContain("Counsel must check the labour-law and WPS " +
        "position before any live partner is connected.");
      expect(text).toContain("Nothing here changes how salary is paid");
      expect(text).toContain("Demo adapter");
      expect(text).toContain("They are not market data and not a quote");
    });

  it("saves an instruction, shows the sample conversion, and undoes",
    async () => {
      show(["remit"], "employee");
      await screen.findByRole("heading", { name: "Remittance split" });
      fireEvent.change(screen.getByLabelText("How to split"),
        { target: { value: "fixed" } });
      fill("Mother", "1000");
      fireEvent.click(screen.getByRole("button",
        { name: "Save instruction" }));
      expect(await screen.findByText("Instruction saved.")).toBeTruthy();
      const list = await screen.findByRole("list",
        { name: "My instructions" });
      expect(list.textContent).toContain("Mother, in INR");
      // (1,000.00 - 10.00) x 22.50 = 22,275.00
      expect(list.textContent).toContain("22,275.00 INR");
      expect(list.textContent).toContain("Sample rate: 22.50 INR per dirham");
      fireEvent.click(screen.getByRole("button", { name: /Undo/i }));
      expect(screen.queryByRole("list", { name: "My instructions" }))
        .toBeNull();
    });

  it("opens the drawer with the arithmetic line by line", async () => {
    show(["remit"], "employee");
    await screen.findByRole("heading", { name: "Remittance split" });
    fireEvent.change(screen.getByLabelText("How to split"),
      { target: { value: "fixed" } });
    fill("Mother", "1000");
    fireEvent.click(screen.getByRole("button",
      { name: "Save instruction" }));
    await screen.findByRole("list", { name: "My instructions" });
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: Converted (sample rate)" }));
    const drawer = await screen.findByRole("dialog");
    expect(drawer.textContent).toContain("Less the partner's fee");
    expect(drawer.textContent).toContain("Times the sample rate: 22.50 INR");
    expect(drawer.textContent).toContain("22,275.00 INR");
    expect(drawer.textContent).toContain("As we read it");
  });

  it("refuses a bad value with a plain message", async () => {
    show(["remit"], "employee");
    await screen.findByRole("heading", { name: "Remittance split" });
    fireEvent.change(screen.getByLabelText(/Percentage/),
      { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText(/Beneficiary label/),
      { target: { value: "Mother" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Save instruction" }));
    expect((await screen.findByRole("alert")).textContent)
      .toContain("valid percentage or amount");
  });

  it("HR sees counts only: no name, no amount, no one else's rows",
    async () => {
      show(["remit"], "hr", { logs: [
        mine("emp-001", "rs-1", 123_456), mine("emp-002", "rs-2", 5_000)] });
      await screen.findByRole("heading", { name: "Remittance split" });
      const counts = await screen.findByRole("heading",
        { name: "Use across the company" });
      const section = counts.closest("section")!;
      expect(within(section).getByText("People using it")).toBeTruthy();
      expect(section.textContent).toContain("2");
      expect(screen.queryByRole("list", { name: "My instructions" }))
        .toBeNull();
      expect(document.body.textContent).not.toContain("Mother, in");
      expect(findMoney(document.body.textContent ?? "")).toEqual([]);
    });

  it("an employee does not see the counts or others' instructions",
    async () => {
      show(["remit"], "employee", { logs: [
        mine("emp-002", "rs-2", 5_000)] });
      await screen.findByRole("heading", { name: "Remittance split" });
      expect(screen.queryByRole("heading",
        { name: "Use across the company" })).toBeNull();
      expect(screen.queryByRole("list", { name: "My instructions" }))
        .toBeNull();
    });

  it("masks every amount when amounts are hidden", async () => {
    show(["remit"], "employee", { hide: true });
    await screen.findByRole("heading", { name: "Remittance split" });
    fireEvent.change(screen.getByLabelText("How to split"),
      { target: { value: "fixed" } });
    fill("Mother", "1000");
    fireEvent.click(screen.getByRole("button",
      { name: "Save instruction" }));
    const list = await screen.findByRole("list",
      { name: "My instructions" });
    expect(list.textContent).toContain("•");
    expect(list.textContent).not.toContain("22,275");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["remit"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["remit"], "employee");
    expect(await screen.findByRole("heading",
      { name: "تقسيم التحويلات" })).toBeTruthy();
    expect(document.body.textContent).toContain("محوّل تجريبي");
  });
});
