import { act, cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { CalendarView } from "../../src/marketing/Calendar";
import { useMarketing, type Mkt } from "../../src/marketing/useMarketing";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

type SeatName = "manager" | "exec" | "read";
const SEATS: Record<SeatName, { role: Role; grants: string[] }> = {
  manager: { role: "hr", grants: [] },
  exec: { role: "employee", grants: ["marketing_exec"] },
  read: { role: "employee", grants: ["finance_officer"] },
};

function Boot(p: { seat: SeatName; lang: "en" | "ar";
  children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const x = SEATS[p.seat];
    const meId = x.role === "employee" ? data.people.people()[0]!.id : null;
    setLang(p.lang);
    dispatch({ type: "sign-in", role: x.role, meId,
      grants: x.grants as never, readOnly: false } as never);
    setReady(true);
  }, [data, dispatch, setLang, p.seat, p.lang]);
  return ready ? <>{p.children}</> : null;
}

let last: Mkt | undefined;
function Scr(p: { rest: string[] }) {
  const mkt = useMarketing();
  last = mkt;
  return <CalendarView mkt={mkt} rest={p.rest} />;
}

function show(seat: SeatName, lang: "en" | "ar", rest: string[] = []) {
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot seat={seat} lang={lang}><Scr rest={rest} /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => { cleanup(); last = undefined; });

const LEAK = /\b(cal|core)\.[A-Za-z]{2,}/;
const type = (label: string, v: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
};

describe("Marketing calendar", () => {
  it("draws the month grid, Monday first, every cell labelled",
    async () => {
      const { container } = show("manager", "en", ["2026-11"]);
      await screen.findByRole("heading", { level: 1,
        name: "Calendar" });
      expect(container.querySelectorAll("h1").length).toBe(1);
      const grid = screen.getByRole("grid");
      const heads = within(grid).getAllByRole("columnheader")
        .map((h) => h.textContent);
      expect(heads[0]).toBe("Mon");
      expect(heads[6]).toBe("Sun");
      const cells = grid.querySelectorAll("td[data-day]");
      expect(cells.length).toBe(30);
      for (const c of cells) {
        expect(c.getAttribute("aria-label")).toMatch(/no entries|entr/);
      }
      expect(grid.querySelector("td[data-day='2026-11-12']")!
        .getAttribute("aria-label")).toMatch(/1 entry/);
      expect(grid.querySelector(
        "a[href='#/marketing/events/evt-s1']")).not.toBeNull();
      expect(grid.querySelector(
        "a[href='#/marketing/calendar/item/cnt-s1']")).not.toBeNull();
      expect(grid.querySelector("td[tabindex='0']")).not.toBeNull();
      expect(container.querySelector(
        "a[href='#/marketing/calendar/2026-10']")).not.toBeNull();
      expect(container.querySelector(
        "a[href='#/marketing/calendar/2026-12']")).not.toBeNull();
      expect(LEAK.test(container.textContent ?? "")).toBe(false);
    });

  it("marks today in its month", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const today = screen.getByRole("grid")
      .querySelector(`td[data-day='${last!.today}']`)!;
    expect(today.getAttribute("aria-current")).toBe("date");
  });

  it("shows the list view with kind markers", async () => {
    const { container } = show("manager", "en", ["list"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("grid")).toBeNull();
    expect(container.textContent).toMatch(/Campaign: /);
    expect(container.textContent).toMatch(/Event: /);
    expect(container.textContent).toMatch(/Content: /);
  });

  it("adds a content line and sets its state", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const n = last!.w.content.length;
    type("Channel", "email");
    type("Title (English)", "Quarter wrap-up note");
    fireEvent.click(screen.getByRole("button",
      { name: "Add to the calendar" }));
    expect(last!.w.content.length).toBe(n + 1);
    const line = last!.w.content.at(-1)!;
    expect(line.title).toBe("Quarter wrap-up note");
    expect(container.querySelector(
      `a[href='#/marketing/calendar/item/${line.id}']`)).not.toBeNull();
    const row = container.querySelector(`li a[href$='${line.id}']`)!
      .closest("li")!;
    fireEvent.click(within(row).getByRole("button", { name: "Ready" }));
    expect(last!.w.content.find((c) => c.id === line.id)!.state)
      .toBe("ready");
  });

  it("asks for a title and a platform in words", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button",
      { name: "Add to the calendar" }));
    expect(screen.getByText("Give the line a title.")).toBeTruthy();
    expect(screen.getByText("Choose the platform of the post."))
      .toBeTruthy();
  });

  it("opens a content line to read and edit", async () => {
    show("manager", "en", ["item", "cnt-s1"]);
    await screen.findByRole("heading", { level: 1,
      name: "Webinar countdown post" });
    fireEvent.click(screen.getByRole("button", { name: "Posted" }));
    expect(last!.w.content.find((c) => c.id === "cnt-s1")!.state)
      .toBe("posted");
    expect(screen.getByRole("button", { name: "Save changes" }))
      .toBeTruthy();
  });

  it("renders Arabic with no leaked keys", async () => {
    const { container } = show("manager", "ar", ["2026-11"]);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
    expect(screen.getByRole("grid").querySelector("td[data-day=" +
      "'2026-11-12']")!.getAttribute("aria-label")).toMatch(/[؀-ۿ]/);
  });

  it("a read-only seat sees the calendar and no write controls",
    async () => {
      const { container } = show("read", "en", ["2026-11"]);
      await screen.findByRole("heading", { level: 1 });
      expect(container.querySelectorAll("button").length).toBe(0);
      expect(container.querySelectorAll("input, select, textarea")
        .length).toBe(0);
      expect(container.textContent).toMatch(/can read the calendar/);
    });
});
