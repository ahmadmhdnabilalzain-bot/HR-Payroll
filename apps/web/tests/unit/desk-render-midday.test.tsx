import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findMoney } from "../../src/ui/moneyScan";
import { showDesk as show } from "../helpers/show";

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

describe("midday-break evidence, rendered", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("shows the figures, the days and the demo labels", async () => {
    show(["midday"]);
    const list = await screen.findByRole("list",
      { name: "Days at or over the threshold" });
    expect(within(list).getAllByRole("heading", { level: 2 }).length)
      .toBe(16);
    expect(list.textContent).toMatch(/Heat index 43, threshold 41\./);
    expect(screen.getByText("Days at or over the threshold",
      { selector: "span" }).closest("dl")?.querySelector("dd")?.textContent)
      .toMatch(/^16/);
    expect(screen.getByText("Outdoor-role shifts across the window",
      { selector: "span" }).closest("dl")?.querySelector("dd")?.textContent)
      .toMatch(/^22/);
    expect(screen.getByText(/Demo setting: sample values/)).toBeTruthy();
    expect(screen.getByText(/Demo adapter: sample data/)).toBeTruthy();
    expect(screen.getByText(/mohre\.gov\.ae, read on 30 November 2026/))
      .toBeTruthy();
    expect(screen.getByText(/makes no claim that your company meets/))
      .toBeTruthy();
  });

  it("opens the arithmetic behind the days and the shifts", async () => {
    show(["midday"]);
    await screen.findByRole("list", { name: "Days at or over the threshold" });
    fireEvent.click(screen.getByRole("button", { name:
      "Why this figure: Days at or over the threshold" }));
    const days = await screen.findByRole("dialog");
    expect(days.textContent).toContain("Threshold: heat index 41");
    expect(days.textContent).toContain(
      "2 November 2026: heat index 43 is at or above 41.");
    expect(days.textContent).toContain("Days at or over: 16.");
    cleanup();
    show(["midday"]);
    await screen.findByRole("list", { name: "Days at or over the threshold" });
    fireEvent.click(screen.getByRole("button", { name:
      "Why this figure: Outdoor-role shifts across the window" }));
    const shifts = await screen.findByRole("dialog");
    expect(shifts.textContent).toContain("Break window: 12:30 to 15:00");
    expect(shifts.textContent).toContain("Shifts across the window: 22.");
  });

  it("records a step for a day and takes it back", async () => {
    show(["midday"]);
    await screen.findByRole("list", { name: "Days at or over the threshold" });
    const before = screen.getAllByRole("button",
      { name: "Break was scheduled" }).length;
    fireEvent.click(screen.getAllByRole("button",
      { name: "Break was scheduled" })[0]!);
    expect(await screen.findByText("Recorded: break scheduled.")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Break was scheduled" })
      .length).toBe(before - 1);
    fireEvent.click(screen.getByRole("button", { name: /Undo/ }));
    expect(screen.getAllByRole("button", { name: "Break was scheduled" })
      .length).toBe(before);
  });

  it("saves the company's own setting and the list follows", async () => {
    show(["midday"]);
    await screen.findByRole("list", { name: "Days at or over the threshold" });
    fireEvent.change(screen.getByLabelText("Heat index at or above"),
      { target: { value: "45" } });
    fireEvent.click(screen.getByRole("button", { name: "Save setting" }));
    expect(await screen.findByText("Setting saved.")).toBeTruthy();
    const list = await screen.findByRole("list",
      { name: "Days at or over the threshold" });
    expect(within(list).getAllByRole("heading", { level: 2 }).length)
      .toBe(5);
    expect(screen.getByText(/Set by your company\./)).toBeTruthy();
    expect(screen.queryByText(/Demo setting: sample values/)).toBeNull();
  });

  it("shows no amount, even when amounts are hidden", async () => {
    show(["midday"], "hr", { hide: true });
    await screen.findByRole("list", { name: "Days at or over the threshold" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["midday"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["midday"]);
    expect(await screen.findByRole("heading",
      { name: "أدلة استراحة منتصف النهار" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "أيام عند الحد أو فوقه" }))
      .toBeTruthy();
    expect(screen.getByText(/محوّل تجريبي/)).toBeTruthy();
  });
});
