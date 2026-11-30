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

describe("policy against practice, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("lists nine comparisons, the sample leave one to review", async () => {
    show(["policy-gap"]);
    const list = await screen.findByRole("list", { name: "Comparisons" });
    expect(within(list).getAllByRole("heading", { level: 2 }).length)
      .toBe(9);
    expect(list.textContent).toContain("Ask at least 7 days ahead");
    expect(list.textContent).toContain("2 of 6");
    expect(list.textContent).toContain("Not compared yet");
    expect(screen.getByText("1 to review")).toBeTruthy();
    expect(screen.getByText("Comparisons not made")).toBeTruthy();
  });

  it("opens the arithmetic of a difference in the explain drawer",
    async () => {
      show(["policy-gap"]);
      fireEvent.click(await screen.findByRole("button",
        { name: "Why this figure: Leave asked for ahead of time" }));
      const drawer = await screen.findByRole("dialog");
      expect(drawer.textContent).toContain("Policy value: Ask at least 7");
      expect(drawer.textContent).toContain(
        "lr-003: asked 1 April 2026, starts 6 April 2026, 5 days ahead; " +
        "written 7; difference −2");
      expect(drawer.textContent).toContain("Differences: 2 of 6");
      expect(drawer.textContent).toContain("As we read it");
    });

  it("marks it reviewed, with a toast, and undoes it", async () => {
    show(["policy-gap"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Mark reviewed: Leave asked for ahead of time" }));
    expect(await screen.findByText("Marked as reviewed.")).toBeTruthy();
    expect(screen.getByText("Up to date")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(await screen.findByRole("button",
      { name: "Mark reviewed: Leave asked for ahead of time" }))
      .toBeTruthy();
  });

  it("books a task for HR", async () => {
    show(["policy-gap"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Book a task: Leave asked for ahead of time" }));
    expect(await screen.findByText("Task booked for HR.")).toBeTruthy();
    expect(screen.getByText("Task booked")).toBeTruthy();
  });

  it("shows no amount, so Hide amounts has nothing to mask", async () => {
    show(["policy-gap"], "hr", { hide: true });
    await screen.findByRole("list", { name: "Comparisons" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager or a manager", async () => {
    show(["policy-gap"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
    cleanup();
    show(["policy-gap"], "manager");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["policy-gap"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "السياسة مقابل الممارسة" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "المقارنات" })).toBeTruthy();
  });
});
