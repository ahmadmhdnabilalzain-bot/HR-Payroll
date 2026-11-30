import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Links } from "../../src/marketing/Links";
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
  return <Links mkt={mkt} rest={p.rest} />;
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

const LEAK = /\b(lnk|core)\.[A-Za-z]{2,}/;
const typeIn = (label: string | RegExp, v: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
};
const BASE = "https://www.zarqan-demo.example/offers";

describe("Marketing links", () => {
  it("lists tracked links with the demo words", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Links" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    expect(container.querySelector("a[href$='#/marketing/links/lnk-s1']"))
      .not.toBeNull();
    expect(container.textContent).toMatch(/simulated in the demo/);
    expect(container.textContent).toMatch(/utm_source=newsletter/);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("says which field is wrong, then previews the address",
    async () => {
      show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      typeIn(/^Base address/, "http://nope.example");
      expect(screen.getAllByText(/must start with https/).length)
        .toBeGreaterThan(0);
      typeIn(/^Base address/, BASE);
      typeIn(/^Source/, "Spring Mail");
      typeIn(/^Medium/, "email");
      expect(screen.getAllByText(/Campaign name is needed/).length)
        .toBeGreaterThan(0);
      typeIn(/^Campaign name/, "spring");
      expect(screen.getByText(`${BASE}?utm_source=spring-mail&` +
        "utm_medium=email&utm_campaign=spring")).toBeTruthy();
    });

  it("saves a link", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const n = last!.w.links.length;
    typeIn(/^Label/, "Spring link");
    typeIn(/^Base address/, BASE);
    typeIn(/^Source/, "spring");
    typeIn(/^Medium/, "email");
    typeIn(/^Campaign name/, "spring");
    fireEvent.click(screen.getByRole("button", { name: "Save link" }));
    expect(last!.w.links.length).toBe(n + 1);
    expect(last!.w.links.at(-1)!.label).toBe("Spring link");
  });

  it("fills the fields from a campaign", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText("Campaign it belongs to"),
      { target: { value: "camp-s1" } });
    expect((screen.getByLabelText(/^Campaign name/) as HTMLInputElement)
      .value).toBe("business-welcome");
  });

  it("adds a demo click", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const before = last!.w.links.find((l) => l.id === "lnk-s1")!.clicks;
    fireEvent.click(screen.getByRole("button", { name:
      "Add a demo click to Welcome e-mail button" }));
    expect(last!.w.links.find((l) => l.id === "lnk-s1")!.clicks)
      .toBe(before + 1);
  });

  it("copies without throwing when the clipboard is missing",
    async () => {
      show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      fireEvent.click(screen.getByRole("button", { name:
        "Copy the address of Welcome e-mail button" }));
      expect(await screen.findAllByText(/Copying is not available|copied/))
        .not.toHaveLength(0);
    });

  it("shows a link page with how the address is built", async () => {
    const { container } = show("manager", "en", ["lnk-s1"]);
    await screen.findByRole("heading", { level: 1,
      name: "Welcome e-mail button" });
    expect(screen.getByRole("heading", { name:
      "How this address is built" })).toBeTruthy();
    expect(container.textContent).toMatch(/Business account welcome/);
    expect(screen.getByText("Why this address")).toBeTruthy();
    expect(container.querySelectorAll("h1").length).toBe(1);
  });

  it("renders in Arabic", async () => {
    const { container } = show("manager", "ar");
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
  });

  it("gives a read only seat no write buttons", async () => {
    const { container } = show("read", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: /demo click/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Save link" })).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getAllByText(/can read links/).length)
      .toBeGreaterThan(0);
  });
});
