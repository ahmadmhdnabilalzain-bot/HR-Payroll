import { cleanup, fireEvent, render, screen } from
  "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Templates } from "../../src/marketing/Templates";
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
  return <Templates mkt={mkt} rest={p.rest} />;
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

const LEAK = /\b(tpl|cmp|core)\.[A-Za-z-]{2,}/;

describe("Templates list", () => {
  it("lists templates by channel with use links", async () => {
    const { container } = show("exec", "en");
    await screen.findByRole("heading", { level: 1, name: "Templates" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    for (const n of ["E-mail", "Message", "Social post"]) {
      expect(screen.getAllByRole("heading", { name: n }).length)
        .toBeGreaterThan(0);
    }
    const use = container.querySelector("a[href$='/campaigns/new/tpl-s1']");
    expect(use).not.toBeNull();
    expect(container.querySelector("a[href$='/templates/tpl-s1']"))
      .not.toBeNull();
    expect(container.querySelector("a[href$='/templates/new']"))
      .not.toBeNull();
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("a read seat sees no new or use links", async () => {
    const { container } = show("read", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(container.querySelector("a[href$='/templates/new']")).toBeNull();
    expect(container.querySelector("a[href*='/campaigns/new']")).toBeNull();
    expect(container.textContent).toMatch(/cannot change them/);
  });

  it("renders Arabic with no raw keys", async () => {
    const { container } = show("exec", "ar");
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });
});

describe("Template editor", () => {
  it("asks for a name and the text before saving", async () => {
    show("exec", "en", ["new"]);
    await screen.findByRole("heading", { level: 1, name: "New template" });
    const before = last!.state.marketing.templates.length;
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));
    expect(await screen.findByText("Give the template a name."))
      .toBeTruthy();
    expect(screen.getByText("Write the text.")).toBeTruthy();
    expect(last!.state.marketing.templates.length).toBe(before);
  });

  it("saves a new template and shows a live preview", async () => {
    const { container } = show("exec", "en", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText(/^Name \(English\)/),
      { target: { value: "Thanks note" } });
    fireEvent.change(screen.getByLabelText(/^Text \(English\)/),
      { target: { value: "Dear {first_name} of {company}" } });
    expect(container.textContent)
      .toMatch(/Dear Amira of Example Trading/);
    const before = last!.state.marketing.templates.length;
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));
    expect(last!.state.marketing.templates.length).toBe(before + 1);
    expect(last!.state.marketing.templates.at(-1)?.name)
      .toBe("Thanks note");
  });

  it("editing a built-in copies it into the state", async () => {
    show("manager", "en", ["tpl-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(last!.state.marketing.templates.length).toBe(0);
    fireEvent.change(screen.getByLabelText(/^Name \(English\)/),
      { target: { value: "Welcome, edited" } });
    fireEvent.click(screen.getByRole("button", { name: "Save template" }));
    expect(await screen.findByText("Saved.")).toBeTruthy();
    expect(last!.state.marketing.templates.length).toBe(1);
    expect(last!.w.templates.find((t) => t.id === "tpl-s1")?.name)
      .toBe("Welcome, edited");
  });

  it("a read seat sees the preview but no form", async () => {
    show("read", "en", ["tpl-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Save template" }))
      .toBeNull();
    expect(screen.getByText("Preview")).toBeTruthy();
  });

  it("says when a template does not exist", async () => {
    show("exec", "en", ["tpl-nope"]);
    expect(await screen.findByText("This template does not exist."))
      .toBeTruthy();
  });

  it("renders Arabic", async () => {
    const { container } = show("exec", "ar", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });
});
