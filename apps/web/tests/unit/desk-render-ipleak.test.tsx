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

describe("leaver checklist, rendered", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("says company systems only and lists the leaver's steps", async () => {
    show(["ip-leak"]);
    const list = await screen.findByRole("list", { name: "Leavers" });
    expect(document.body.textContent).toContain(
      "Nothing here reads a personal account, personal email, messages, " +
      "files or browsing");
    expect(within(list).getByText("James Whitfield")).toBeTruthy();
    expect(list.textContent).toContain("Company systems to check " +
      "(last 30 days)");
    expect(list.textContent).toContain("Remind the leaver of the " +
      "confidentiality terms in the contract");
    expect(within(list).getByRole("link",
      { name: /resignation|employee file/ })).toBeTruthy();
  });

  it("marks a step done with its date, then undoes it", async () => {
    show(["ip-leak"]);
    const list = await screen.findByRole("list", { name: "Leavers" });
    fireEvent.click(within(list).getByRole("button",
      { name: "Mark done: Close access to Remote access (VPN)" }));
    expect(await screen.findByText("Marked done.")).toBeTruthy();
    expect(list.textContent).toContain("Done 27 October 2026");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(await within(list).findByRole("button",
      { name: "Mark done: Close access to Remote access (VPN)" }))
      .toBeTruthy();
  });

  it("marks a log checked by hand, with the system named", async () => {
    show(["ip-leak"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Mark Company email and calendar log checked" }));
    expect(await screen.findByText("Marked checked.")).toBeTruthy();
  });

  it("marks all access steps and books the handover task", async () => {
    show(["ip-leak"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Mark all 7 access steps done" }));
    expect(await screen.findByText("7 marked done.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Book the handover task" }));
    expect(await screen.findByText("Handover task booked.")).toBeTruthy();
    expect(screen.getByText("Handover task booked")).toBeTruthy();
  });

  it("opens the arithmetic of the figures and of the dates", async () => {
    show(["ip-leak"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Why these figures" }));
    let drawer = await screen.findByRole("dialog");
    expect(drawer.textContent).toContain("James Whitfield: 0 of 16 steps " +
      "done, 16 open, 16 past due.");
    expect(drawer.textContent).toContain("As we read it");
    fireEvent.click(within(drawer).getByRole("button"));
    cleanup();
    show(["ip-leak"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Why these dates for James Whitfield" }));
    drawer = await screen.findByRole("dialog");
    expect(drawer.textContent).toContain(
      "Close access: 15 October 2026 + 0 days = 15 October 2026");
    expect(drawer.textContent).toContain(
      "Handover of files: 15 October 2026 − 7 days = 8 October 2026");
  });

  it("shows IT the system steps only, no contract, no handover", async () => {
    show(["ip-leak"], "it");
    const list = await screen.findByRole("list", { name: "Leavers" });
    expect(within(list).getByText("James Whitfield")).toBeTruthy();
    expect(list.textContent).not.toContain("confidentiality");
    expect(list.textContent).not.toContain("named owner");
    expect(within(list).queryAllByRole("link").length).toBe(0);
    expect(screen.getByText(/You see the system steps only/)).toBeTruthy();
    fireEvent.click(within(list).getByRole("button",
      { name: "Mark done: Rotate the shared credentials the person knew" }));
    expect(await screen.findByText("Marked done.")).toBeTruthy();
  });

  it("shows no amount, so Hide amounts has nothing to mask", async () => {
    show(["ip-leak"], "hr", { hide: true });
    await screen.findByRole("list", { name: "Leavers" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to a manager", async () => {
    show(["ip-leak"], "manager");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["ip-leak"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "قائمة مراجعة المغادرين لحماية معلومات الشركة" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "المغادرون" })).toBeTruthy();
  });
});
