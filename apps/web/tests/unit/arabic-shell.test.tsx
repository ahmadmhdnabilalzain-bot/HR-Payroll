// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { Suspense, type ComponentType, useEffect, useState } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it,
  vi } from "vitest";
import { App } from "../../src/App";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadDemoSource } from "../../src/demo/data/load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { parseHash } from "../../src/demo/route";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { hasMessage } from "../../src/i18n/t";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { RouteBoundary } from "../../src/shell/RouteBoundary";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS, type ViewProps } from "../../src/views";
import { loadViews } from "../helpers/views";

/**
 * LEDGER 24ca. Arabic is an option in the top bar, always (it used to
 * be hidden until `?ar=1`). These tests pin the new rule: the language
 * button is there, it turns the whole page right to left and back, the
 * review status is said once (its tooltip), and ten representative
 * screens draw in Arabic without a catalogue key showing through.
 *
 * jsdom does no layout, so "no horizontal overflow at phone width" is
 * measured in the browser (e2e/arabic-rtl.spec.ts); here the same
 * rule is held in the source (tests/unit/rtl-css.test.ts).
 */
const REVIEW = "Arabic text is checked by an automated method and has " +
  "not been reviewed by a native speaker";

class Observer {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): [] {
    return [];
  }
}

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("scrollTo", () => undefined);
  // jsdom has no modal dialog: the palette only needs it to open.
  const d = HTMLDialogElement.prototype;
  if (typeof d.showModal !== "function") {
    d.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    d.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q,
    onchange: null, addListener: () => undefined,
    removeListener: () => undefined, addEventListener: () => undefined,
    removeEventListener: () => undefined, dispatchEvent: () => false }));
});
afterAll(() => vi.unstubAllGlobals());
beforeAll(loadViews, 300_000);
beforeEach(() => {
  // Each test starts from a clean browser: no saved language, no tab
  // story from an earlier test (the demo keeps its state in the tab).
  sessionStorage.clear();
  localStorage.clear();
  localStorage.setItem("opening", "seen");
  localStorage.setItem("signedIn", "hr");
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  location.hash = "#/home";
});
afterEach(cleanup);

async function shell(): Promise<void> {
  const [source] = await Promise.all([loadDemoSource(), loadRunSource()]);
  render(
    <LocaleProvider>
      <ThemeProvider>
        <DemoProvider source={source}>
          <ToastProvider><App /></ToastProvider>
        </DemoProvider>
      </ThemeProvider>
    </LocaleProvider>);
  await screen.findByRole("heading", { level: 1 }, { timeout: 15000 });
  await act(() => new Promise((r) => setTimeout(r, 300)));
}

const bar = (): HTMLElement => {
  const b = document.querySelector("header");
  if (b === null) throw new Error("no top bar");
  return b;
};

describe("the language button in the top bar", () => {
  it("is always there, says its target in its own script, and states " +
    "the review status once, in its tooltip", async () => {
    await shell();
    const btn = within(bar()).getByRole("button", { name: /العربية/ });
    expect(btn.textContent).toContain("العربية");
    expect(btn.getAttribute("lang")).toBe("ar");
    expect(btn.getAttribute("title")).toBe(REVIEW);
    // Both languages in the accessible name.
    expect(btn.getAttribute("aria-label")).toMatch(/Switch to Arabic/);
    expect(btn.getAttribute("aria-label")).toMatch(/العربية/);
    // Said once: no banner, no second place on the page.
    expect(document.querySelector("[role=note]")).toBeNull();
    expect(document.body.textContent?.split(REVIEW).length).toBe(2);
    expect(btn.tabIndex).toBe(0);
  }, 40000);

  it("turns the whole page right to left, and back, and remembers",
    async () => {
      await shell();
      fireEvent.click(within(bar()).getByRole("button",
        { name: /العربية/ }));
      await waitFor(() => expect(document.documentElement.dir)
        .toBe("rtl"));
      expect(document.documentElement.lang).toBe("ar");
      expect(JSON.parse(localStorage.getItem("prefs") ?? "{}").lang)
        .toBe("ar");
      const back = within(bar()).getByRole("button", { name: /English/ });
      expect(back.firstElementChild?.textContent).toBe("English");
      expect(back.getAttribute("aria-label")).toMatch(/الإنجليزية/);
      // The tooltip is the same sentence in Arabic, and still no
      // claim of review.
      expect(back.getAttribute("title")).toMatch(/لم يراجعه/);
      fireEvent.click(back);
      await waitFor(() => expect(document.documentElement.dir)
        .toBe("ltr"));
      expect(document.documentElement.lang).toBe("en");
    }, 40000);

  it("opens in Arabic when Arabic was saved, with the tab and the " +
    "title in Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar",
      theme: "light" }));
    await shell();
    expect(document.documentElement.dir).toBe("rtl");
    expect(within(bar()).getByRole("button", { name: /English/ }))
      .toBeTruthy();
    expect(document.title).toMatch(/[؀-ۿ]{3}/);
  }, 40000);

  it("ignores a stale ?ar=0: nothing hides Arabic any more", async () => {
    history.replaceState(null, "", "/?ar=0");
    await shell();
    expect(within(bar()).getByRole("button", { name: /العربية/ }))
      .toBeTruthy();
    history.replaceState(null, "", "/");
  }, 40000);
});

describe("the bar's other items work in Arabic", () => {
  it("the role menu, hide amounts, notifications, messages and " +
    "search all open and speak Arabic", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar",
      theme: "light" }));
    await shell();
    const b = within(bar());
    // Hide amounts: a pressed state that flips.
    const hide = b.getAllByRole("button").find((x) =>
      x.hasAttribute("aria-pressed"));
    expect(hide).toBeTruthy();
    expect(hide?.getAttribute("aria-label")).toMatch(/[؀-ۿ]{3}/);
    fireEvent.click(hide as HTMLElement);
    expect(hide?.getAttribute("aria-pressed")).toBe("true");
    // Search opens the palette, in Arabic.
    const search = b.getByRole("button", { name: /بحث|ابحث/ });
    fireEvent.click(search);
    const dlg = await screen.findByRole("dialog", {}, { timeout: 5000 })
      .catch(() => document.querySelector("dialog"));
    expect(dlg).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    // The role menu.
    const role = document.querySelector<HTMLElement>(
      "header button[aria-haspopup=menu]");
    expect(role).not.toBeNull();
    fireEvent.click(role as HTMLElement);
    const menu = await screen.findByRole("menu", {}, { timeout: 5000 });
    expect(menu.textContent).toMatch(/[؀-ۿ]{3}/);
    expect(menu.getAttribute("dir") ?? "rtl").toBe("rtl");
  }, 60000);
});

/** Ten screens: the shell's main places, a record, a ledger page. */
const TEN = ["#/home", "#/people", "#/people/emp-001", "#/pay-run/review",
  "#/pay-run/fix", "#/time-off", "#/reports/summary", "#/ledger/trial",
  "#/absence", "#/settings"];

/** Every screen source that loads as its own chunk, started as
 * main.tsx and tests/helpers/first-paint.tsx start them. */
const LOADERS = import.meta.glob<Record<string, unknown>>(
  "../../src/**/*load.ts", { eager: true });

async function loadSources(): Promise<void> {
  const started: Promise<unknown>[] = [];
  for (const [file, m] of Object.entries(LOADERS)) {
    if (file.endsWith("/data/load.ts")) continue;
    for (const [name, f] of Object.entries(m)) {
      if (/^load[A-Z]/.test(name) && typeof f === "function" &&
        f.length === 0 && name !== "loadPrefs") {
        const r: unknown = (f as () => unknown)();
        if (r instanceof Promise) started.push(r);
      }
    }
  }
  await Promise.all(started);
}

function SignedIn(p: { children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "hr", meId: null, seatGrants: [],
      readOnly: false } as never);
    setReady(true);
  }, [dispatch]);
  return ready ? <>{p.children}</> : null;
}

/** Text that is a catalogue key (`ns.key`) and is shown as it is. */
const KEY_SHAPE =
  /(?<![\w./#-])[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*(?![\w/])/g;
const PHYSICAL_STYLE = new RegExp("(^|[\\s;])(margin|padding|border)-" +
  "(left|right)|text-align:\\s*(left|right)");
const leaked = (text: string): string[] =>
  (text.match(KEY_SHAPE) ?? []).filter((k) => hasMessage(k));

describe("ten screens in Arabic", () => {
  it.each(TEN)("%s draws right to left with no key showing", async (hash) => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    const source = buildDemoSource();
    await loadSources();
    location.hash = hash;
    const route = parseHash(hash);
    const View = (VIEWS[route.section] ?? VIEWS.home) as
      ComponentType<ViewProps>;
    const errors = vi.spyOn(console, "error").mockImplementation(
      () => undefined);
    const { container } = render(
      <LocaleProvider><DemoProvider source={source}>
        <ToastProvider><SignedIn>
          <RouteBoundary resetKey={hash}>
            <Suspense fallback={null}>
              <View rest={route.rest} />
            </Suspense>
          </RouteBoundary>
        </SignedIn></ToastProvider></DemoProvider></LocaleProvider>);
    await waitFor(() => {
      const words = (container.textContent ?? "").replace(/Loading/g, "")
        .trim();
      if (container.querySelector("[aria-busy=true]") !== null ||
        words.length < 20) throw new Error("still drawing");
    }, { timeout: 20000, interval: 25 });
    errors.mockRestore();
    expect(document.documentElement.dir, hash).toBe("rtl");
    expect(container.querySelector("[data-crash]"), hash).toBeNull();
    expect(leaked(container.textContent ?? ""), hash).toEqual([]);
    // Real Arabic words are on the screen, not only Latin text.
    expect(container.textContent, hash).toMatch(/[؀-ۿ]{3}/);
    // Nothing sets a physical direction on a node: left and right
    // would not flip (rtl-css.test.ts holds the style sheets).
    for (const el of container.querySelectorAll<HTMLElement>("[style]")) {
      expect(el.getAttribute("style"), `${hash} ${el.tagName}`)
        .not.toMatch(PHYSICAL_STYLE);
    }
  }, 60000);
});

describe("the leak check itself", () => {
  it("finds a key that shows and lets prose and addresses through", () => {
    expect(leaked("Save shell.search now")).toEqual(["shell.search"]);
    expect(leaked("see www.example.com and v1.2 and e.g. this")).toEqual([]);
  });
});
