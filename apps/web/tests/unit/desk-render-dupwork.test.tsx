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

describe("duplicate-work radar, rendered", () => {
  afterEach(() => { cleanup(); localStorage.removeItem("prefs"); });

  it("lists the pairs to look at, labelled as a demo adapter",
    async () => {
      show(["dup-work"]);
      const list = await screen.findByRole("list",
        { name: "Pairs to look at" });
      expect(within(list).getAllByRole("listitem").length).toBe(2);
      expect(list.textContent).toMatch(/Finance and Operations/);
      expect(list.textContent).toMatch(/Shared words: checklist, /);
      expect(list.textContent).toMatch(/Overlap 67%: 4 shared of 6 words/);
      expect(screen.getByText("2 to look at")).toBeTruthy();
      expect(screen.getByRole("note").textContent)
        .toMatch(/^Demo adapter/);
      expect(document.body.textContent)
        .not.toMatch(/\b(score of|ranked)\b/i);
    });

  it("explains a pair with the arithmetic, line by line", async () => {
    show(["dup-work"]);
    await screen.findByRole("list", { name: "Pairs to look at" });
    fireEvent.click(screen.getByRole("button", { name:
      /^Why this figure: IT and Legal/ }));
    const dlg = await screen.findByRole("dialog", { name:
      /^Why this figure: IT and Legal/ });
    const text = dlg.textContent ?? "";
    expect(text).toMatch(/Words of the first title \(IT\)/);
    expect(text).toMatch(/Shared: 4 \(access, quarterly, report, review\)/);
    expect(text).toMatch(/5 \+ 5 - 4 = 6/);
    expect(text).toMatch(/4 \/ 6 = 67%/);
    expect(text).toMatch(/Setting: 50% \(set by your company\)/);
    expect(text).toMatch(/as we read it/i);
  });

  it("explains a headline figure too", async () => {
    show(["dup-work"]);
    await screen.findByRole("list", { name: "Pairs to look at" });
    fireEvent.click(screen.getByRole("button", { name:
      "Why this figure: Open items read" }));
    const dlg = await screen.findByRole("dialog", { name:
      "Why this figure: Open items read" });
    expect(dlg.textContent).toMatch(/The adapter returned 12; 11 were read/);
  });

  it("books a talk as a task and marks not a duplicate, each undoable",
    async () => {
      show(["dup-work"]);
      await screen.findByRole("list", { name: "Pairs to look at" });
      fireEvent.click(screen.getAllByRole("button",
        { name: "Not a duplicate" })[0]!);
      expect(await screen.findByText("Marked not a duplicate."))
        .toBeTruthy();
      expect(screen.getByText("Marked not a duplicate", { selector:
        "span" })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Book a talk" }));
      expect(await screen.findByText("Talk booked as a task."))
        .toBeTruthy();
      expect(screen.queryByRole("button", { name: "Book a talk" }))
        .toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
      expect(await screen.findByRole("button", { name: "Book a talk" }))
        .toBeTruthy();
    });

  it("saves the company's setting and the list follows", async () => {
    show(["dup-work"]);
    await screen.findByRole("list", { name: "Pairs to look at" });
    fireEvent.change(screen.getByLabelText("Overlap needed, in percent"),
      { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Save setting" }));
    expect(await screen.findByText("Setting saved.")).toBeTruthy();
    const list = screen.getByRole("list", { name: "Pairs to look at" });
    expect(within(list).getAllByRole("listitem").length).toBe(3);
    expect(screen.getByText("Set by your company.")).toBeTruthy();
  });

  it("reads this app's own tasks through the same port", async () => {
    show(["dup-work"]);
    await screen.findByRole("list", { name: "Pairs to look at" });
    fireEvent.click(screen.getByRole("button",
      { name: "This app's tasks" }));
    expect(await screen.findByText("Reading from: This app's tasks."))
      .toBeTruthy();
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("shows no amount, so Hide amounts has nothing to mask", async () => {
    show(["dup-work"], "hr", { hide: true });
    await screen.findByRole("list", { name: "Pairs to look at" });
    expect(findMoney(document.body.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(["dup-work"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("renders in Arabic, with the demo label in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    show(["dup-work"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "رادار العمل المكرّر" })).toBeTruthy();
    expect(screen.getByRole("note").textContent).toMatch(/^محوّل تجريبي/);
    expect(screen.getByRole("list", { name: "أزواج للمراجعة" }))
      .toBeTruthy();
  });
});
