import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

describe("corporate tax flags, rendered", () => {
  afterEach(() => { cleanup(); localStorage.removeItem("prefs"); });

  it("shows the figures, the rules and what was not verified",
    async () => {
      show(["ct-flags"]);
      const list = await screen.findByRole("list",
        { name: "Lines to look at" });
      expect(within(list).getAllByRole("listitem").length).toBe(6);
      expect(screen.getByRole("table", { name: "By rule" })).toBeTruthy();
      expect(document.body.textContent).toMatch(/Article 33, clause 2/);
      expect(document.body.textContent).toMatch(/read on/);
      expect(screen.getByText("Looked for, not verified, so not built"))
        .toBeTruthy();
    });

  it("opens the working of a figure with its arithmetic", async () => {
    show(["ct-flags"]);
    await screen.findByRole("list", { name: "Lines to look at" });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Why this figure: Entertainment SAMPLE-04" })[0]!);
    const d = await screen.findByRole("dialog",
      { name: "Why this figure" });
    expect(d.textContent).toMatch(/Article 32/);
    expect(d.textContent).toMatch(/50%/);
    expect(d.textContent).toMatch(/AED\s?333\.33/);
    expect(d.textContent).toMatch(/AED\s?166\.67/);
    expect(d.textContent).toMatch(/AED\s?166\.66/);
    expect(d.textContent).toMatch(/Amount on the line/);
    expect(d.textContent).toMatch(/Allowed part/);
    expect(d.textContent).toMatch(/As we read it/);
  });

  it("marks reviewed and books a task, each with an undo toast",
    async () => {
      show(["ct-flags"]);
      await screen.findByRole("list", { name: "Lines to look at" });
      fireEvent.click(screen.getAllByRole("button",
        { name: "Mark reviewed" })[0]!);
      expect(await screen.findByText("Marked reviewed.")).toBeTruthy();
      fireEvent.click(screen.getAllByRole("button",
        { name: "Book a task" })[0]!);
      expect(await screen.findByText("Task booked for the finance team."))
        .toBeTruthy();
      expect(screen.getAllByRole("button", { name: "Mark reviewed" })
        .length).toBe(4);
    });

  it("masks every amount when amounts are hidden", async () => {
    show(["ct-flags"], "hr", { hide: true });
    await screen.findByRole("list", { name: "Lines to look at" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
    expect(document.body.textContent).toContain("•");
  });

  it("is not available to the IT manager", async () => {
    show(["ct-flags"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["ct-flags"]);
    expect(await screen.findByRole("heading",
      { name: "تنبيهات ضريبة الشركات" })).toBeTruthy();
  });
});
