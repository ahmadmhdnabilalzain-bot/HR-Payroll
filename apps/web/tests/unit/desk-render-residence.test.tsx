import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { ctx, start } from "../helpers/desk";
import { showDesk as show } from "../helpers/show";

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

const other = ctx(start("hr")).name("emp-018");
/** The figure of a flat tile: the dd after the dt that holds the label. */
const stat = (label: string | RegExp): string =>
  screen.getByText(label, { selector: "span" }).closest("dt")
    ?.nextElementSibling?.textContent ?? "";

describe("days outside the UAE, rendered", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("shows HR everyone's days away and who is near the limit", async () => {
    show(["residence"]);
    const list = await screen.findByRole("list",
      { name: "People and their trips" });
    expect(within(list).getAllByRole("heading", { level: 2 }).length)
      .toBe(5);
    expect(list.textContent).toContain(other);
    expect(list.textContent).toMatch(/At or over your company's limit/);
    expect(list.textContent).toMatch(/Within 30 days of the limit/);
    expect(list.textContent).toMatch(/Over the limit by 8/);
    expect(stat("People to look at")).toMatch(/^4/);
    expect(stat("People at or over the limit")).toMatch(/^1/);
    expect(stat("Trips declared")).toMatch(/^9/);
    expect(screen.getByText(/Demo setting: sample values/)).toBeTruthy();
    expect(screen.getByText(/This page states no legal limit/)).toBeTruthy();
  });

  it("opens the arithmetic of days away and days left", async () => {
    show(["residence"]);
    await screen.findByRole("list", { name: "People and their trips" });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Why this figure: Days away" })[0]!);
    const away = await screen.findByRole("dialog");
    expect(away.textContent).toContain("the leaving day counts, the " +
      "return day does not");
    expect(away.textContent).toContain("Days away in total: 188.");
    cleanup();
    show(["residence"]);
    await screen.findByRole("list", { name: "People and their trips" });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Why this figure: Days left" })[0]!);
    const left = await screen.findByRole("dialog");
    expect(left.textContent).toContain("Days left: 180 less 188 is -8.");
    expect(left.textContent).toContain("Alert steps: 90, 60, 30");
  });

  it("opens the arithmetic of the people to look at", async () => {
    show(["residence"]);
    await screen.findByRole("list", { name: "People and their trips" });
    fireEvent.click(screen.getByRole("button",
      { name: "Why this figure: People to look at" }));
    const d = await screen.findByRole("dialog");
    expect(d.textContent).toContain("People listed: 4.");
    expect(d.textContent).toContain(other);
  });

  it("an employee declares a trip and sees only their own", async () => {
    show(["residence"], "employee", { meId: "emp-028" });
    await screen.findByRole("heading", { name: "Days outside the UAE" });
    expect(screen.getByText("Trips declared: none yet")).toBeTruthy();
    expect(document.body.textContent).not.toContain(other);
    expect(screen.queryByText("Your company's limit and alerts")).toBeNull();
    fireEvent.change(screen.getByLabelText("Leaving date"),
      { target: { value: "2026-10-01" } });
    fireEvent.click(screen.getByLabelText("Still away"));
    fireEvent.click(screen.getByRole("button", { name: "Declare trip" }));
    expect(await screen.findByText("Trip declared.")).toBeTruthy();
    const list = await screen.findByRole("list",
      { name: "People and their trips" });
    expect(list.textContent).toContain("Days away: 27");
    expect(list.textContent).toContain("Days left: 153");
    expect(document.body.textContent).not.toContain(other);
    fireEvent.click(screen.getByRole("button", { name: "Record return" }));
    expect(await screen.findByText("Return recorded.")).toBeTruthy();
    expect(screen.getByRole("list", { name: "People and their trips" })
      .textContent).toContain("Days away: 26");
    fireEvent.click(screen.getByRole("button", { name: /Undo/ }));
    expect(screen.getByRole("list", { name: "People and their trips" })
      .textContent).toContain("Days away: 27");
  });

  it("refuses a return before the leaving day, with a reason", async () => {
    show(["residence"], "employee", { meId: "emp-028" });
    await screen.findByRole("heading", { name: "Days outside the UAE" });
    fireEvent.change(screen.getByLabelText("Leaving date"),
      { target: { value: "2026-10-05" } });
    fireEvent.change(screen.getByLabelText("Return date"),
      { target: { value: "2026-10-01" } });
    expect(screen.getByText(/return date must be after/)).toBeTruthy();
  });

  it("HR saves the company's own limit", async () => {
    show(["residence"]);
    await screen.findByRole("list", { name: "People and their trips" });
    fireEvent.change(screen.getByLabelText("Limit, days away"),
      { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "Save setting" }));
    expect(await screen.findByText("Setting saved.")).toBeTruthy();
    expect(stat("People at or over the limit")).toMatch(/^0/);
    expect(screen.getByText(/Set by your company\./)).toBeTruthy();
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["residence"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["residence"]);
    expect(await screen.findByRole("heading",
      { name: "أيام الإقامة خارج الدولة" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "الأشخاص ورحلاتهم" }))
      .toBeTruthy();
  });
});
