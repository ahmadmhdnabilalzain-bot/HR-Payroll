import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { loadRunSource } from "../../src/demo/data/run-load";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { LabourRulesView } from "../../src/labourrules/LabourRulesView";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The four pages, rendered: reminders with a source and a booking,
 * leavers with Not computed, notice with leave, the reference with the
 * current run's figures unchanged, the masks (Hide amounts, the IT
 * seat) and the refusal for other roles.
 */
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};
// The run chunk is lazy: have it loaded before the first render.
beforeAll(async () => {
  await loadRunSource();
}, 30_000);
afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{`${String(state.labourRules.log.length)}|${
    String(state.tasksMade.length)}|${String(state.auditAdded.length)}`}</p>;
}

function page(role: "hr" | "gm" | "it" | "manager", rest: string[],
  hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}>
            <LabourRulesView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}
const probe = () => screen.getByTestId("probe").textContent ?? "";
const type = (label: string | RegExp, v: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });

describe("hire reminders", () => {
  it("lists dated reminders with a source, books one as a task, " +
    "and explains it", async () => {
    page("hr", ["hire"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "Hire reminders" })).toBeTruthy();
    const list = screen.getByRole("list", { name: "Reminders" });
    const items = within(list).getAllByRole("listitem");
    expect(items.length).toBeGreaterThan(1);
    expect(within(items[0]!).getByText(/not a filing/)).toBeTruthy();
    expect(within(items[0]!).getByRole("link", { name: "Open the source" })
      .getAttribute("href")).toMatch(/^https:\/\//);
    expect(screen.getAllByText("Not computed").length).toBeGreaterThan(3);
    expect(probe().startsWith("0|0|")).toBe(true);
    const books = screen.getAllByRole("button", { name: /^Book as a task/ });
    fireEvent.click(books[0]!);
    expect(probe().startsWith("1|1|")).toBe(true);
    expect(screen.getAllByText("Booked as a task").length).toBe(1);
    fireEvent.click(screen.getAllByRole("button", { name: /^Explain: / })[0]!);
    expect(screen.getAllByText("Rules used").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Rule id:/).length).toBeGreaterThan(0);
    for (const a of screen.getAllByRole("link")) {
      expect(a.getAttribute("href") ?? "").toMatch(/^(#\/|https:\/\/)/);
    }
  });
});

describe("leavers", () => {
  it("shows the dues date, the grace and Not computed, and books",
    async () => {
      page("hr", ["exit"]);
      await screen.findByRole("heading", { level: 1, name: "Leavers" });
      const card = document.querySelector("[data-leaver='emp-014']")!;
      expect(card.textContent).toContain("29 October 2026");
      expect(card.textContent).toContain(
        "grace after the residence is cancelled: 30 days");
      expect(card.textContent).toMatch(/Not computed/);
      expect(card.textContent).toMatch(/Nothing has been cancelled or filed/);
      fireEvent.change(screen.getByLabelText(/^Residence category/),
        { target: { value: "long-term-residence" } });
      expect(card.textContent).toContain(
        "grace after the residence is cancelled: 180 days");
      fireEvent.click(within(card as HTMLElement).getByRole("button",
        { name: /^Book as a task/ }));
      expect(probe().startsWith("1|1|")).toBe(true);
    });
});

describe("notice and leave", () => {
  it("starts after the scheduled return when notice falls in leave",
    async () => {
      page("hr", ["notice"]);
      await screen.findByRole("heading", { level: 1,
        name: "Notice and leave" });
      fireEvent.change(screen.getByLabelText(/^Person/),
        { target: { value: "emp-018" } });
      type(/^Notice given on/, "2026-11-17");
      expect(screen.getByLabelText(/^Leave on that date/)
        .querySelectorAll("option").length).toBe(2);
      fireEvent.change(screen.getByLabelText(/^Leave on that date/),
        { target: { value: "lr-004" } });
      const res = document.querySelector("[data-notice-result]")!;
      expect(res.querySelector("[data-start]")!.textContent)
        .toBe("22 November 2026");
      expect(res.textContent).toMatch(/as we read it/i);
      fireEvent.click(screen.getByLabelText(/Both sides agreed/));
      type(/^Agreed start date/, "2026-11-30");
      expect(res.querySelector("[data-start]")!.textContent)
        .toBe("30 November 2026");
      type(/^Agreed start date/, "2026-11-10");
      expect(screen.getByRole("alert").textContent).toContain("after the " +
        "notice date");
    });
});

describe("statutory reference", () => {
  it("tests the current run at 85% with the held amount, unchanged",
    { timeout: 30000 }, async () => {
      page("hr", ["reference"]);
      await screen.findByRole("heading", { level: 1,
        name: "Statutory reference" });
      const wps = await screen.findByLabelText(/^Wages due/);
      expect((wps as HTMLInputElement).value).toBe("933730.94");
      expect((screen.getByLabelText(/^Transferred/) as HTMLInputElement)
        .value).toBe("908430.94");
      expect(document.querySelector("[data-wps-held]")!.textContent)
        .toContain("25,300.00");
      const r = document.querySelector("[data-wps-result]")!;
      expect(r.getAttribute("data-wps-result")).toBe("true");
      expect(r.textContent).toContain("97.29%");
      expect(document.querySelector("[data-annex]")!.textContent)
        .toContain("monitoring");
      expect(probe().startsWith("0|0|")).toBe(true);
    });

  it("computes the ILOE category and keeps the employer duty Not computed",
    async () => {
      page("hr", ["reference"]);
      type(/^Monthly basic salary/, "16000");
      const r = await screen.findByText(/^Category A/);
      expect(r).toBeTruthy();
      type(/^Monthly basic salary/, "16000.01");
      expect(screen.getByText(/^Category B/)).toBeTruthy();
      expect(document.body.textContent).toMatch(/Employer duty|employer/);
      expect(document.body.textContent).toContain("Not computed");
      type(/^Work permit received on/, "2024-01-10");
      expect(document.querySelector("[data-iloe-by]")!.textContent)
        .toContain("10 May 2024");
      type(/^Work permit received on/, "2023-01-10");
      expect(document.querySelector("[data-iloe-by]")!.textContent)
        .toContain("Not computed");
    });

  it("a permit before the first rule pack is not computed, no crash",
    async () => {
      page("hr", ["reference"]);
      type(/^Work permit received on/, "2021-06-01");
      const by = document.querySelector("[data-iloe-by]")!;
      expect(by.textContent).toContain("Not computed");
      expect(by.textContent).toContain("2022-02-02");
    });

  it("lists what we do not compute with a reason each", async () => {
    page("hr", ["reference"]);
    await screen.findByRole("heading", { level: 1,
      name: "Statutory reference" });
    const list = document.querySelector("[data-not-computed-list]")!;
    expect(list.querySelectorAll("[data-not-computed]").length)
      .toBeGreaterThanOrEqual(13);
    expect(list.textContent).toContain("GCC nationals");
    expect(list.textContent).toContain("Emiratisation items not confirmed");
  });
});

describe("the entry date on a hire reminder", () => {
  it("says the joining date stands in, and HR enters the real one",
    async () => {
      page("hr", ["hire"]);
      const row = (await screen.findAllByText(/Joining date used until/))[0]!;
      expect(row.textContent).toContain("until the entry date is entered");
      const box = document.querySelector("[data-entry=joining] input")!;
      fireEvent.change(box, { target: { value: "2026-10-20" } });
      fireEvent.click(screen.getAllByRole("button",
        { name: "Save entry date" })[0]!);
      expect((await screen.findAllByText(/Counted from the entry date/))
        .length).toBeGreaterThan(0);
    });
});

describe("masks and roles", () => {
  it("shows no amount while amounts are hidden, on every page",
    { timeout: 40000 }, async () => {
      for (const rest of [["hire"], ["exit"], ["notice"], ["reference"]]) {
        const { unmount } = page("hr", rest, true);
        await screen.findAllByRole("heading", { level: 1 });
        if (rest[0] === "reference") {
          await screen.findAllByText(/^Amounts are hid/, {},
            { timeout: 25000 });
        }
        const text = [document.body.textContent ?? "",
          ...[...document.querySelectorAll("input")].map((i) => i.value)];
        expect(text.flatMap((x) => findMoney(x)), rest[0]).toEqual([]);
        if (rest[0] === "reference") {
          expect(text.join(" "), "the paid percentage").not.toContain(
            "97.29");
        }
        unmount();
      }
    });

  it("shows nothing to the IT seat or a manager", async () => {
    for (const role of ["it", "manager"] as const) {
      for (const rest of [["hire"], ["reference"]]) {
        const { unmount } = page(role, rest);
        await screen.findAllByRole("heading");
        expect(screen.queryByText("Hire reminders")).toBeNull();
        expect(screen.queryByText("Statutory reference")).toBeNull();
        expect(screen.queryByLabelText(/^Wages due/)).toBeNull();
        unmount();
      }
    }
  });

  it("opens an unknown page as missing, not blank", async () => {
    page("hr", ["nothing"]);
    expect((await screen.findAllByRole("heading")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Hire reminders")).toBeNull();
  });
});
