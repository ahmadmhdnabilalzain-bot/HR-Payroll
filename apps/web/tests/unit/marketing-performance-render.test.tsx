import { act, cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Performance } from "../../src/marketing/Performance";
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
  return <Performance mkt={mkt} rest={p.rest} />;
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

const LEAK = /\b(prf|core)\.[A-Za-z]{2,}/;
const card = (name: string): HTMLElement =>
  screen.getByText(name, { selector: "span" }).closest("li")!;
const reach = (c: HTMLElement): string => {
  const li = within(c).getByText("Total reach").closest("li")!;
  return li.querySelector("button")!.textContent ?? "";
};

describe("Marketing performance", () => {
  it("shows the dashboard, one h1, three categories", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Performance" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    for (const n of ["Social media", "Search and website",
      "AI assistants and agents"]) {
      expect(screen.getAllByRole("heading", { name: n }).length)
        .toBeGreaterThan(0);
    }
    expect(screen.getByText("Engagement rate")).toBeTruthy();
    expect(screen.getByText("Average position")).toBeTruthy();
    expect(screen.getByText("Share named")).toBeTruthy();
    expect(container.textContent).toMatch(/Demo adapter/);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("connecting an adapter asks consent, then changes totals",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      const before = reach(container);
      fireEvent.click(within(card("TikTok"))
        .getByRole("button", { name: "Connect (demo)" }));
      expect(screen.getByText(/^Demo connection: sample figures/)).toBeTruthy();
      expect(screen.getByText("Private messages, people's names, " +
        "passwords")).toBeTruthy();
      fireEvent.click(screen.getByRole("button",
        { name: "Confirm demo connection" }));
      expect(within(card("TikTok")).getByRole("button",
        { name: "Disconnect (demo)" })).toBeTruthy();
      expect(reach(container)).not.toBe(before);
      expect(last!.w.connections.some((c) =>
        c.adapterId === "demo-tiktok" && c.active)).toBe(true);
    });

  it("disconnecting every social adapter shows the empty state",
    async () => {
      show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      for (const n of ["Instagram", "Facebook", "LinkedIn"]) {
        fireEvent.click(within(card(n))
          .getByRole("button", { name: "Disconnect (demo)" }));
      }
      expect(screen.getAllByText(/Nothing is connected in this category/)
        .length).toBe(1);
      expect(screen.getAllByRole("link", { name: "Go to connections" })
        .length).toBe(1);
    });

  it("never asks for a credential, token or account", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(within(card("TikTok"))
      .getByRole("button", { name: "Connect (demo)" }));
    expect(container.querySelectorAll("input, textarea, select").length)
      .toBe(0);
    expect(container.querySelector("input[type=password]")).toBeNull();
  });

  for (const seat of ["read", "exec"] as const) {
    it(`gives a ${seat} seat no connect buttons`, async () => {
      const { container } = show(seat, "en");
      await screen.findByRole("heading", { level: 1 });
      expect(screen.queryAllByRole("button",
        { name: /Connect \(demo\)|Disconnect/ }).length).toBe(0);
      expect(container.textContent).toMatch(/Only a manager connects/);
      expect(container.textContent).toMatch(/Connected \(demo\)/);
    });
  }

  it("renders Arabic with no raw keys", async () => {
    const { container } = show("manager", "ar");
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
    expect(screen.getAllByRole("button", { name: "اتصال (تجريبي)" }).length)
      .toBeGreaterThan(0);
  });

  it("shows a category page, an adapter page and an unknown one",
    async () => {
      const a = show("manager", "en", ["ai"]);
      await screen.findByRole("heading", { level: 1,
        name: "AI assistants and agents" });
      act(() => {
        last!.act({ type: "mkt-connect", adapterId: "demo-ai-ready",
          by: last!.me, on: last!.today });
      });
      expect(screen.getByText(/checks pass/)).toBeTruthy();
      expect(a.container.querySelectorAll("table").length).toBeGreaterThan(0);
      cleanup();
      const b = show("manager", "en", ["demo-seo"]);
      await screen.findByRole("heading", { level: 1,
        name: "Search visibility" });
      expect(b.container.querySelectorAll("tbody tr").length)
        .toBeGreaterThanOrEqual(8);
      cleanup();
      show("manager", "en", ["demo-nope"]);
      await screen.findByText("There is no adapter with this name.");
    });

  it("opens the working behind a figure", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const li = screen.getByText("Total reach").closest("li")!;
    await act(async () => { fireEvent.click(li.querySelector("button")!); });
    expect((await screen.findAllByText(/made-up sample figures/)).length)
      .toBeGreaterThan(0);
  });
});
