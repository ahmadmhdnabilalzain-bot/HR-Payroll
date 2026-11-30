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

describe("building and energy, rendered", () => {
  afterEach(() => { cleanup(); localStorage.removeItem("prefs"); });

  it("shows each zone's counts and kWh, labelled as a demo adapter",
    async () => {
      show(["building"]);
      const table = await screen.findByRole("table",
        { name: "Zones, last four weeks" });
      expect(within(table).getAllByRole("row").length).toBe(5);
      expect(table.textContent).toMatch(/B3 Project floor/);
      expect(table.textContent).toMatch(/kWh per occupant-day/);
      expect(screen.getByRole("note").textContent)
        .toMatch(/^Demo adapter/);
      expect(screen.getByText("2 to look at")).toBeTruthy();
    });

  it("explains a zone's figure with the arithmetic", async () => {
    show(["building"]);
    await screen.findByRole("table", { name: "Zones, last four weeks" });
    fireEvent.click(screen.getByRole("button", { name:
      "Why this figure: B3 Project floor, kWh per occupant-day" }));
    const dlg = await screen.findByRole("dialog", { name:
      /^Why this figure: B3 Project floor, kWh per occupant-day/ });
    expect(dlg.textContent).toMatch(/kWh \/ \d+ occupant-days/);
    expect(dlg.textContent).toMatch(/as we read it/i);
    fireEvent.click(within(dlg).getByRole("button"));
  });

  it("explains a proposal weekday by weekday against the setting",
    async () => {
      show(["building"]);
      await screen.findByRole("table", { name: "Zones, last four weeks" });
      fireEvent.click(screen.getByRole("button", { name:
        "Why this figure: B3 Project floor, Used-under setting" }));
      const dlg = await screen.findByRole("dialog", { name:
        /^Why this figure: B3 Project floor, Used-under setting/ });
      expect(dlg.textContent).toMatch(/Wednesdays: \d+ days; peak counts/);
      expect(dlg.textContent).toMatch(/Setting 30%: under it, so it is/);
    });

  it("books a review and leaves another, each with an undo toast",
    async () => {
      show(["building"]);
      const list = await screen.findByRole("list",
        { name: "Zones used under the setting" });
      expect(list.textContent).toMatch(
        /B3 Project floor is used under 30% of its seats on Wednesdays/);
      fireEvent.click(screen.getAllByRole("button",
        { name: "Leave as it is" })[1]!);
      expect(await screen.findByText("Left as it is.")).toBeTruthy();
      fireEvent.click(screen.getByRole("button",
        { name: "Book the review" }));
      expect(await screen.findByText("Review booked as a task."))
        .toBeTruthy();
      expect(screen.getByText("Nothing to look at")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
      expect(await screen.findByRole("button",
        { name: "Book the review" })).toBeTruthy();
    });

  it("saves the company's level and the proposals follow", async () => {
    show(["building"]);
    await screen.findByRole("table", { name: "Zones, last four weeks" });
    fireEvent.change(screen.getByLabelText("Used under, percent of seats"),
      { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Save setting" }));
    expect(await screen.findByText("Setting saved.")).toBeTruthy();
    expect(await screen.findByText("No zone is under the setting"))
      .toBeTruthy();
  });

  it("shows no amount, so Hide amounts has nothing to mask", async () => {
    show(["building"], "hr", { hide: true });
    await screen.findByRole("table", { name: "Zones, last four weeks" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["building"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic, with the demo label in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["building"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "المبنى والطاقة" })).toBeTruthy();
    expect(screen.getByRole("note").textContent).toMatch(/^محوّل تجريبي/);
    expect(screen.getByRole("table", { name: "المناطق، آخر أربعة أسابيع" }))
      .toBeTruthy();
  });
});
