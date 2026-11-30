import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Forms } from "../../src/marketing/Forms";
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
  return <Forms mkt={mkt} rest={p.rest} />;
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

const LEAK = /\b(frm|core)\.[A-Za-z]{2,}/;
const typeIn = (label: string | RegExp, v: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
};

describe("Marketing forms", () => {
  it("lists the forms with a row link and a new button", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Forms" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    expect(container.querySelector("a[href$='#/marketing/forms/form-s1']"))
      .not.toBeNull();
    expect(container.querySelector("a[href$='#/marketing/forms/new']"))
      .not.toBeNull();
    expect(screen.getAllByText("Live").length).toBeGreaterThan(0);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("builds a form from the builder", async () => {
    show("manager", "en", ["new"]);
    await screen.findByRole("heading", { level: 1, name: "New form" });
    typeIn(/^Name \(English\)/, "Zed form");
    fireEvent.click(screen.getByRole("button", { name: "Save form" }));
    expect(screen.getByText("Write the consent text.")).toBeTruthy();
    typeIn(/^Consent text \(English\)/, "I agree to be contacted.");
    fireEvent.click(screen.getByLabelText("Ask for a phone number"));
    fireEvent.click(screen.getByRole("button", { name: "Save form" }));
    const f = last!.w.forms.find((x) => x.name === "Zed form");
    expect(f).toBeDefined();
    expect(f!.askPhone).toBe(true);
    expect(f!.askCompany).toBe(false);
  });

  it("shows the form page, preview and an unticked test box",
    async () => {
      const { container } = show("manager", "en", ["form-s1"]);
      await screen.findByRole("heading", { level: 1,
        name: "Business account enquiry" });
      expect(screen.getByText("Preview of the public form",
        { selector: "h2" })).toBeTruthy();
      expect(screen.getByText("Try it as a visitor")).toBeTruthy();
      expect(container.textContent).toMatch(/simulating a visitor/);
      const box = screen.getByLabelText(/I agree to receive messages/,
        { selector: "input:not([disabled])" }) as HTMLInputElement;
      expect(box.checked).toBe(false);
      expect(screen.getByLabelText("utm_campaign")).toBeTruthy();
      expect((screen.getByLabelText("utm_campaign") as HTMLInputElement)
        .value).toBe("business-welcome");
    });

  it("submits as a visitor and says what happened", async () => {
    show("manager", "en", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const n = last!.w.submissions.length;
    typeIn("Name *", "Test Visitor");
    typeIn("E-mail address", "visitor@test.example");
    fireEvent.click(screen.getByLabelText(/I agree to receive messages/,
      { selector: "input:not([disabled])" }));
    fireEvent.click(screen.getByRole("button",
      { name: "Submit as a visitor" }));
    expect(last!.w.submissions.length).toBe(n + 1);
    const sub = last!.w.submissions.at(-1)!;
    expect(sub.campaignId).toBe("camp-s1");
    expect(sub.consent).toBe(true);
    const res = screen.getByText("What happened").parentElement!;
    expect(res.textContent).toMatch(/Attributed to the campaign/);
    expect(res.textContent).toMatch(/Consent was recorded/);
    expect(res.textContent).toMatch(last!.crmOn ? /CRM lead|Passing/
      : /Kept in Marketing: CRM is not part of this copy/);
    expect(last!.w.consents.some((c) =>
      c.key === "visitor@test.example")).toBe(true);
  });

  it("records no consent when the box is left alone", async () => {
    show("manager", "en", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    typeIn("Name *", "Quiet Visitor");
    typeIn("E-mail address", "quiet@test.example");
    fireEvent.click(screen.getByRole("button",
      { name: "Submit as a visitor" }));
    expect(screen.getByText("What happened").parentElement!.textContent)
      .toMatch(/no consent was recorded/);
    expect(last!.w.consents.some((c) =>
      c.key === "quiet@test.example")).toBe(false);
  });

  it("pauses and resumes a form, and a paused form takes nothing",
    async () => {
      show("manager", "en", ["form-s1"]);
      await screen.findByRole("heading", { level: 1 });
      fireEvent.click(screen.getByRole("button", { name: "Pause form" }));
      expect(last!.w.forms.find((x) => x.id === "form-s1")!.state)
        .toBe("paused");
      expect(screen.getAllByText(/paused/i).length).toBeGreaterThan(0);
      expect(screen.queryByRole("button",
        { name: "Submit as a visitor" })).toBeNull();
      fireEvent.click(screen.getByRole("button",
        { name: "Resume form" }));
      expect(last!.w.forms.find((x) => x.id === "form-s1")!.state)
        .toBe("live");
    });

  it("lists the captures of the form", async () => {
    show("manager", "en", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText("Khalid Siddiqui")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Captures" })).toBeTruthy();
  });

  it("renders in Arabic", async () => {
    const { container } = show("manager", "ar", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });

  it("gives a read only seat no write buttons", async () => {
    const { container } = show("read", "en", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button",
      { name: /Pause|Resume|Submit/ })).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector("a[href$='/edit']")).toBeNull();
    expect(screen.getByText(/Only a manager can pause or resume/))
      .toBeTruthy();
  });

  it("gives an exec the test but not pause", async () => {
    show("exec", "en", ["form-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Pause form" })).toBeNull();
    expect(screen.getByRole("button", { name: "Submit as a visitor" }))
      .toBeTruthy();
  });
});
