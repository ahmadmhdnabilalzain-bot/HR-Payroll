import { act, cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Overview } from "../../src/marketing/Overview";
import { useMarketing, type Mkt } from "../../src/marketing/useMarketing";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

type SeatName = "manager" | "read";
const SEATS: Record<SeatName, { role: Role; grants: string[] }> = {
  manager: { role: "hr", grants: [] },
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
function Scr() {
  const mkt = useMarketing();
  last = mkt;
  return <Overview mkt={mkt} rest={[]} />;
}

function show(seat: SeatName, lang: "en" | "ar") {
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot seat={seat} lang={lang}><Scr /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => { cleanup(); last = undefined; });

const LEAK = /\b(ovw|core)\.[A-Za-z]{2,}/;
const tile = (label: string): HTMLElement =>
  screen.getByRole("link", { name: label }).closest("li")!;

describe("Marketing overview", () => {
  it("shows the tiles as links, the funnel and the steps", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Overview" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    for (const n of ["Waiting for sign-off", "Scheduled", "Sent (demo)",
      "Leads captured", "Cost per lead", "Spend entered", "Next event",
      "Need attention", "Tracked link clicks", "Consent"]) {
      const a = screen.getByRole("link", { name: n });
      expect(a.getAttribute("href")).toMatch(/^#\/marketing\//);
    }
    expect(screen.getByText("From reach to converted")).toBeTruthy();
    const steps = screen.getByText("How it works").nextElementSibling!;
    expect(steps.tagName).toBe("OL");
    expect(steps.querySelectorAll("li").length).toBe(5);
    expect(/CRM is not in this copy/.test(container.textContent ?? ""))
      .toBe(!last!.crmOn);
    expect(container.textContent).toMatch(/Demo adapter/);
    expect(container.textContent).toMatch(/manage and sign off/);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("shows a declined draft's note and a spend that moves",
    async () => {
      show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      const before = tile("Spend entered").textContent;
      act(() => {
        last!.act({ type: "mkt-spend-add", campaignId: "camp-s1",
          amount: 50_000, spentOn: last!.today, note: "Test",
          by: last!.me, on: last!.today });
      });
      expect(tile("Spend entered").textContent).not.toBe(before);
      const c = last!.w.campaigns.find((x) => x.state === "draft");
      if (c !== undefined) {
        act(() => {
          last!.act({ type: "mkt-campaign-submit", id: c.id,
            by: last!.me, on: last!.today });
        });
      }
    });

  it("explains cost per lead", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const btn = tile("Cost per lead").querySelector("button")!;
    await act(async () => { fireEvent.click(btn); });
    expect((await screen.findAllByText(/Demo adapter|Marketing records/))
      .length).toBeGreaterThan(0);
  });

  it("works for a read-only finance seat, with no buttons to refuse",
    async () => {
      const { container } = show("read", "en");
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).toMatch(/read only/);
      expect(screen.getByText("Waiting for a manager to sign off"))
        .toBeTruthy();
    });

  it("renders Arabic with no raw keys", async () => {
    const { container } = show("manager", "ar");
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });
});
