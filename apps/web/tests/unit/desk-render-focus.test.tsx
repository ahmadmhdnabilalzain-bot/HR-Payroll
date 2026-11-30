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

const list = () => screen.findByRole("list",
  { name: "Meetings to consider moving" });

describe("calendar focus, rendered", () => {
  afterEach(() => { cleanup(); localStorage.removeItem("prefs"); });

  it("lists the four meetings that cut across focus time", async () => {
    show(["focus"]);
    const l = await list();
    expect(within(l).getAllByRole("listitem").length).toBe(4);
    expect(l.textContent).toMatch(/Organiser: /);
    expect(screen.getByText("4 to look at")).toBeTruthy();
    expect(screen.getByRole("note").textContent).toMatch(/^Demo adapter/);
    expect(document.body.textContent).toMatch(/Smaller teams/);
  });

  it("explains a figure with the arithmetic, line by line", async () => {
    show(["focus"]);
    await list();
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: Focus minutes cut" }));
    const dlg = await screen.findByRole("dialog",
      { name: "Why this figure: Focus minutes cut" });
    expect(dlg.textContent).toMatch(/30 \+ 30 \+ 45 \+ 30 = 135 minutes/);
  });

  it("shows the cost rates used and masks them when hidden", async () => {
    show(["focus"], "hr", { hide: true });
    await list();
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: Estimated meeting cost" }));
    const dlg = await screen.findByRole("dialog",
      { name: "Why this figure: Estimated meeting cost" });
    expect(dlg.textContent).toMatch(/Grade 7/);
    expect(dlg.textContent).toContain("•");
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("shows an amount when amounts are not hidden", async () => {
    show(["focus"]);
    await list();
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: Estimated meeting cost" }));
    const dlg = await screen.findByRole("dialog",
      { name: "Why this figure: Estimated meeting cost" });
    expect(dlg.textContent).toMatch(/AED\s?200\.00/);
  });

  it("books a task for the organiser, and takes it back", async () => {
    show(["focus"]);
    const l = await list();
    const before = within(l).getAllByRole("button",
      { name: "Ask the organiser to consider moving it" }).length;
    fireEvent.click(within(l).getAllByRole("button",
      { name: "Ask the organiser to consider moving it" })[0]!);
    expect(await screen.findByText("Task booked for the organiser."))
      .toBeTruthy();
    expect(within(l).getAllByRole("button",
      { name: "Ask the organiser to consider moving it" }).length)
      .toBe(before - 1);
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(within(l).getAllByRole("button",
      { name: "Ask the organiser to consider moving it" }).length)
      .toBe(before);
  });

  it("adds a focus block of my own and removes it", async () => {
    show(["focus"]);
    await list();
    fireEvent.click(screen.getByRole("button", { name: "Add focus block" }));
    expect(await screen.findByText("Focus block added.")).toBeTruthy();
    const mine = screen.getByRole("list", { name: "My focus blocks" });
    expect(mine.textContent).toMatch(/Monday, 13:00 to 15:00/);
    fireEvent.click(within(mine).getByRole("button", { name: "Remove" }));
    expect(await screen.findByText("Focus block removed.")).toBeTruthy();
  });

  it("refuses a block that ends before it starts", async () => {
    show(["focus"]);
    await list();
    fireEvent.change(screen.getByLabelText("To"),
      { target: { value: "12:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Add focus block" }));
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/end must be after the start/);
  });

  it("sets a grade-band rate", async () => {
    show(["focus"]);
    await list();
    fireEvent.change(screen.getByLabelText("Amount an hour (AED)"),
      { target: { value: "99.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Set rate" }));
    expect(await screen.findByText("Rate set.")).toBeTruthy();
    const t = screen.getByRole("table", { name: "Grade-band hourly rates" });
    expect(t.textContent).toMatch(/Set by your company/);
  });

  it("a manager sees counts by team and no cost", async () => {
    show(["focus"], "manager");
    await screen.findByRole("heading", { level: 1, name: "Calendar focus" });
    expect(screen.queryByRole("button",
      { name: "Why this figure: Estimated meeting cost" })).toBeNull();
    expect(screen.queryByRole("table", { name: "Grade-band hourly rates" }))
      .toBeNull();
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("an employee sees their own picture, no team table", async () => {
    show(["focus"], "employee");
    await screen.findByRole("heading", { level: 1, name: "Calendar focus" });
    expect(screen.queryByRole("table", { name: "By team" })).toBeNull();
  });

  it("is not available to the IT manager", async () => {
    show(["focus"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic, with the demo label in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["focus"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "تركيز التقويم" })).toBeTruthy();
    expect(screen.getByRole("note").textContent).toMatch(/^محوّل تجريبي/);
    expect(screen.getByRole("list", { name: "اجتماعات يُنظر في نقلها" }))
      .toBeTruthy();
  });
});
