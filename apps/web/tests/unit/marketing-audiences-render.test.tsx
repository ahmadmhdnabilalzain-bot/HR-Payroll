import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Audiences } from "../../src/marketing/Audiences";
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
  return <Audiences mkt={mkt} rest={p.rest} />;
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

const LEAK = /\b(aud|core)\.[A-Za-z]{2,}/;
const typeIn = (label: string | RegExp, v: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
};

describe("Marketing audiences", () => {
  it("shows the three sections with one h1", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Audiences" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    for (const n of ["Segments", "Our own list", "Consent register"]) {
      expect(screen.getAllByRole("heading", { name: n }).length)
        .toBeGreaterThan(0);
    }
    const link = container.querySelector(
      "a[href*='#/marketing/audiences/segments/seg-s4']");
    expect(link).not.toBeNull();
    expect(container.textContent).toMatch(/can be reached|By e-mail/);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("saves a segment and previews who it matches", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText(/^People matched: 5$/)).toBeTruthy();
    typeIn(/^Name \(English\)/, "Zed list");
    fireEvent.click(screen.getByRole("button", { name: "Save segment" }));
    expect(last!.w.segments.some((x) => x.name === "Zed list")).toBe(true);
  });

  it("says CRM audiences are empty when CRM is not here", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    if (last!.crmOn) return;
    expect(screen.getAllByText(/CRM audiences are empty/).length)
      .toBeGreaterThan(0);
  });

  it("adds a person with no box ticked for them", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const boxes = screen.getAllByRole("checkbox");
    for (const x of boxes) expect((x as HTMLInputElement).checked)
      .toBe(false);
    typeIn("Name *", "Zed Person");
    typeIn("E-mail address", "zed@person.example");
    fireEvent.click(screen.getByLabelText("Consent recorded for e-mail"));
    fireEvent.click(screen.getByRole("button", { name: "Add person" }));
    expect(last!.w.people.some((x) => x.name === "Zed Person")).toBe(true);
    expect(last!.w.consents.some((c) => c.key === "zed@person.example" &&
      c.status === "recorded")).toBe(true);
  });

  it("records an opt-out and a consent line from the register",
    async () => {
      show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      const n = last!.w.consents.length;
      fireEvent.click(screen.getByRole("button", { name:
        "Record opt-out: Layla Haddad, E-mail" }));
      expect(last!.w.consents.length).toBe(n + 1);
      expect(last!.w.consents.at(-1)!.status).toBe("opted-out");
      fireEvent.click(screen.getByRole("button", { name:
        "Record consent: Layla Haddad, E-mail" }));
      expect(last!.w.consents.at(-1)!.status).toBe("recorded");
      expect(screen.getByText(/latest line .* wins/)).toBeTruthy();
    });

  it("filters the register by status", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const sel = screen.getByLabelText("Show");
    fireEvent.change(sel, { target: { value: "opted-out" } });
    const table = screen.getAllByRole("table").at(-1)!;
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(within(r).getByText("Opted out")).toBeTruthy();
    }
  });

  it("opens a segment page with its people", async () => {
    const { container } = show("manager", "en",
      ["segments", "seg-s4"]);
    await screen.findByRole("heading", { level: 1,
      name: "Our own subscribers" });
    expect(screen.getByText("Layla Haddad")).toBeTruthy();
    expect(screen.getByText("Why this audience count")).toBeTruthy();
    expect(container.querySelectorAll("h1").length).toBe(1);
  });

  it("renders in Arabic", async () => {
    const { container } = show("manager", "ar");
    await screen.findByRole("heading", { level: 1, name: "الجمهور" });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });

  it("gives a read only seat no write buttons", async () => {
    const { container } = show("read", "en");
    await screen.findByRole("heading", { level: 1 });
    for (const n of ["Save segment", "Add person", "Record consent",
      "Record opt-out"]) {
      expect(screen.queryByRole("button", { name: new RegExp(n) }))
        .toBeNull();
    }
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getAllByText(/Only a manager can save a segment|can read/)
      .length).toBeGreaterThan(0);
  });

  it("lets an exec add people but not save segments", async () => {
    show("exec", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("button", { name: "Add person" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save segment" }))
      .toBeNull();
  });
});
