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

const ready = () => screen.findByRole("table",
  { name: "Desks needed by weekday" });

describe("office space, rendered", () => {
  afterEach(() => { cleanup(); localStorage.removeItem("prefs"); });

  it("shows the desks needed on each weekday", async () => {
    show(["space"]);
    const t = await ready();
    expect(within(t).getAllByRole("row").length).toBe(6);
    expect(t.textContent).toMatch(/Friday\s*1338/);
    expect(screen.getByText("Proposal to review")).toBeTruthy();
    expect(document.body.textContent).toMatch(/Smaller teams/);
    expect(document.body.textContent).toMatch(/Declared work-from-home/);
  });

  it("shows no money until a desk cost is set", async () => {
    show(["space"]);
    await ready();
    expect(document.body.textContent).toMatch(/no desk cost is set/);
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
    fireEvent.change(screen.getByLabelText(
      "Cost of one desk each month (AED)"), { target: { value: "1500" } });
    fireEvent.click(screen.getByRole("button", { name: "Set desk cost" }));
    expect(await screen.findByText("Desk cost set.")).toBeTruthy();
    expect(document.body.textContent).toMatch(/AED\s?7,500\.00/);
  });

  it("masks the saving when amounts are hidden", async () => {
    show(["space"], "hr", { hide: true, logs: [{ idea: "desk-space",
      kind: "cost-set", ref: "company", by: "emp-028", on: "2026-10-27",
      note: "", data: { fils: 150000 } }] });
    await ready();
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
    expect(document.body.textContent).toContain("•");
  });

  it("explains a figure with the arithmetic line by line", async () => {
    show(["space"]);
    await ready();
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: Desks the proposal frees" }));
    const dlg = await screen.findByRole("dialog",
      { name: "Why this figure: Desks the proposal frees" });
    expect(dlg.textContent).toMatch(/0 \+ 5 \+ 0 = 5 desks freed/);
    expect(dlg.textContent).toMatch(/As we read it/);
  });

  it("books the proposal as a task, and takes it back", async () => {
    show(["space"]);
    await ready();
    fireEvent.click(screen.getByRole("button",
      { name: "Book as a task for HR or the General manager" }));
    expect(await screen.findByText("Proposal booked as a task."))
      .toBeTruthy();
    expect(screen.getByText("Proposal booked")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByText("Proposal to review")).toBeTruthy();
  });

  it("changes the desks in a zone", async () => {
    show(["space"]);
    await ready();
    fireEvent.change(screen.getByLabelText("Number of desks"),
      { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Set desks" }));
    expect(await screen.findByText("Desks set.")).toBeTruthy();
    const z = screen.getByRole("table", { name: "Desks by zone" });
    expect(z.textContent).toMatch(/Set by your company/);
  });

  it("is not available to the IT manager or a manager", async () => {
    for (const role of ["it", "manager"] as const) {
      show(["space"], role);
      expect(await screen.findByRole("heading", { name: "Not available" }))
        .toBeTruthy();
      cleanup();
    }
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["space"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "مساحة المكتب" })).toBeTruthy();
    expect(screen.getByRole("table", { name: "المكاتب حسب المنطقة" }))
      .toBeTruthy();
  });
});
