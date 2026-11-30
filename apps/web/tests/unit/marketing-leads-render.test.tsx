import { act, cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Leads } from "../../src/marketing/Leads";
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
function Scr() {
  const mkt = useMarketing();
  last = mkt;
  return <Leads mkt={mkt} rest={[]} />;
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

const LEAK = /\b(led|core)\.[A-Za-z]{2,}/;
const tile = (c: HTMLElement, k: string): string =>
  c.querySelector(`button[data-explain-src="mkt-led-${k}"]`)!
    .textContent ?? "";

describe("Marketing leads and attribution", () => {
  it("shows one h1, nine funnel tiles, each with a drawer",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1, name: "Leads" });
      expect(container.querySelectorAll("h1").length).toBe(1);
      for (const k of ["reached", "opened", "clicked", "captured",
        "inCrm", "qualified", "converted", "spend", "cpl"]) {
        expect(container.querySelector(
          `button[data-explain-src="mkt-led-${k}"]`)).not.toBeNull();
      }
      expect(container.textContent).toMatch(/read from CRM and are not /);
      expect(container.textContent).toMatch(/posts nothing/);
      expect(LEAK.test(container.textContent ?? "")).toBe(false);
    });

  it("links each campaign row, lists captures, says when CRM is off",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      expect(container.querySelector(
        "a[href='#/marketing/campaigns/camp-s1']")).not.toBeNull();
      expect(screen.getByText("Khalid Siddiqui")).toBeTruthy();
      if (!last!.crmOn) {
        expect(container.textContent).toMatch(/CRM is not in this copy/);
        expect(container.querySelector("a[href*='#/crm/leads/']"))
          .toBeNull();
      }
    });

  it("a new capture moves the Captured figure and a filter narrows it",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      const before = parseInt(tile(container, "captured"), 10);
      act(() => last!.act({ type: "mkt-form-submit", submission: {
        formId: "form-s1", name: "Test Visitor",
        email: "visitor@demo.example", phone: "", company: "", message: "",
        consent: true, utmSource: "newsletter", utmMedium: "email",
        utmCampaign: "business-welcome" }, by: last!.me,
      on: last!.today }));
      expect(parseInt(tile(container, "captured"), 10)).toBe(before + 1);
      expect(screen.getByText("Test Visitor")).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Source"),
        { target: { value: "event" } });
      expect(screen.queryByText("Test Visitor")).toBeNull();
      expect(screen.getByText("Noura Siddiqui")).toBeTruthy();
    });

  it("explains cost per lead in words when it is not computed",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      const cpl = tile(container, "cpl");
      const lis = [...container.querySelectorAll("li")];
      const li = lis.find((x) =>
        x.textContent?.startsWith("Cost per lead"))!;
      if (/Not computed/.test(cpl)) {
        expect(within(li).getByText(/^Not computed: no /)).toBeTruthy();
      } else {
        expect(cpl).not.toBe("");
      }
    });

  it("renders Arabic with no leaked keys", async () => {
    const { container } = show("manager", "ar");
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });

  it("a read-only seat sees the figures and no write buttons",
    async () => {
      const { container } = show("read", "en");
      await screen.findByRole("heading", { level: 1 });
      expect(last!.canWork).toBe(false);
      const plain = [...container.querySelectorAll("button")].filter(
        (b) => !b.hasAttribute("data-explain-src"));
      expect(plain.length).toBe(0);
      expect(container.querySelector(
        "button[data-explain-src='mkt-led-spend']")).not.toBeNull();
    });
});
