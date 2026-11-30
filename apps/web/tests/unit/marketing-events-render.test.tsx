import { act, cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Events } from "../../src/marketing/Events";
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
let go: ((r: string[]) => void) | undefined;
function Scr(p: { rest: string[] }) {
  const mkt = useMarketing();
  const [rest, setRest] = useState(p.rest);
  last = mkt;
  go = setRest;
  return <Events mkt={mkt} rest={rest} />;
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

afterEach(() => { cleanup(); last = undefined; go = undefined; });

const LEAK = /\b(evt|core)\.[A-Za-z]{2,}/;
const type = (label: string, v: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
};
const regs = (id: string) => last!.w.registrations.filter((r) =>
  r.eventId === id);
const reg = (name: string, email: string): void => {
  type("Name", name);
  type("E-mail", email);
  fireEvent.click(screen.getByRole("button", { name: "Register" }));
};

describe("Marketing events", () => {
  it("lists events, upcoming first, with links and a new button",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1, name: "Events" });
      expect(container.querySelectorAll("h1").length).toBe(1);
      expect(container.querySelector(
        "a[href='#/marketing/events/evt-s1']")).not.toBeNull();
      expect(container.querySelector(
        "a[href='#/marketing/events/new']")).not.toBeNull();
      const heads = screen.getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent);
      expect(heads.indexOf("Upcoming")).toBeLessThan(
        heads.indexOf("Past"));
      expect(LEAK.test(container.textContent ?? "")).toBe(false);
    });

  it("creates an event from the form", async () => {
    show("manager", "en", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    const n = last!.w.events.length;
    fireEvent.change(screen.getByLabelText("Kind"),
      { target: { value: "webinar" } });
    expect(screen.getByText(/No meeting link is created here/)).toBeTruthy();
    type("Title (English)", "Savings clinic");
    type("Capacity (seats)", "2");
    fireEvent.click(screen.getByRole("button", { name: "Save event" }));
    expect(last!.w.events.length).toBe(n + 1);
    expect(last!.w.events.at(-1)!.title).toBe("Savings clinic");
  });

  it("registers, fills the seats, waits, and moves the queue up",
    async () => {
      show("manager", "en", ["new"]);
      await screen.findByRole("heading", { level: 1 });
      type("Title (English)", "Tiny room");
      type("Capacity (seats)", "1");
      fireEvent.click(screen.getByRole("button", { name: "Save event" }));
      const id = last!.w.events.at(-1)!.id;
      act(() => last!.act({ type: "mkt-event-state", id, state: "open",
        by: last!.me, on: last!.today }));
      act(() => go!([id]));
      await screen.findByRole("heading", { level: 1, name: "Tiny room" });
      expect(screen.getByText(/A seat is left/)).toBeTruthy();
      reg("Amal One", "amal@demo.example");
      expect(screen.getByText("Amal One is registered.")).toBeTruthy();
      expect(screen.getByText(/The event is full/)).toBeTruthy();
      reg("Bader Two", "bader@demo.example");
      expect(screen.getByText("Bader Two is on the waiting list."))
        .toBeTruthy();
      expect(regs(id).map((r) => r.state)).toEqual(["registered",
        "waitlist"]);
      expect(screen.getByText(/first person on the waiting list is moved/))
        .toBeTruthy();
      fireEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]!);
      expect(regs(id).map((r) => r.state)).toEqual(["cancelled",
        "registered"]);
    });

  it("refuses a repeat e-mail and keeps consent unticked", async () => {
    show("manager", "en", ["evt-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    expect(box.checked).toBe(false);
    const n = regs("evt-s1").length;
    reg("Layla Again", "layla@oasis-trading.example");
    expect(screen.getByText(/already registered/)).toBeTruthy();
    expect(regs("evt-s1").length).toBe(n);
  });

  it("a held event marks attendance and explains the rate", async () => {
    const { container } = show("manager", "en", ["evt-s2"]);
    await screen.findByRole("heading", { level: 1 });
    const rate = container.querySelector(
      "button[data-explain-src='mkt-evt-att-evt-s2']")!;
    expect(rate.textContent).toMatch(/67%/);
    const row = screen.getByText("Noura Siddiqui").closest("tr")!;
    fireEvent.click(within(row).getByRole("button",
      { name: "Did not attend" }));
    expect(regs("evt-s2").find((r) => r.name === "Noura Siddiqui")!.state)
      .toBe("no-show");
    expect(container.querySelector(
      "button[data-explain-src='mkt-evt-att-evt-s2']")!.textContent)
      .toMatch(/33%/);
  });

  it("an event before its day cannot be held and says why", async () => {
    show("manager", "en", ["evt-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const held = screen.getByRole("button", { name: "Mark as held" });
    expect((held as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/can be marked as held on or after/))
      .toBeTruthy();
  });

  it("renders Arabic with no leaked keys", async () => {
    const { container } = show("manager", "ar", ["evt-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });

  it("a read-only seat sees no write controls", async () => {
    const { container } = show("read", "en", ["evt-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const plain = [...container.querySelectorAll("button")].filter(
      (b) => !b.hasAttribute("data-explain-src"));
    expect(plain.length).toBe(0);
    expect(container.querySelectorAll("input, textarea").length).toBe(0);
    expect(container.querySelector("a[href$='/edit']")).toBeNull();
  });
});
