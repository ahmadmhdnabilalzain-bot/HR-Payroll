// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { type ComponentType, useEffect, useState } from "react";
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
import type { GrantId } from "../../src/nav/seats";
import type { Role } from "../../src/demo/state";
import type { DemoSource } from "../../src/demo/data/types";
import { SignIn } from "../../src/shell/SignIn";
import { RouteBoundary } from "../../src/shell/RouteBoundary";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS, type ViewProps } from "../../src/views";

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
            <View rest={route.rest} />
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

/**
 * Latin words on an Arabic page. Home for each seat, Checks before pay
 * and the sign-in page must draw with no run of three or more Latin
 * letters in their visible text. The only exceptions are the tokens
 * below: each is a name or code that is not translated in Arabic.
 * Anything else is a missing translation: translate it, do not add a
 * token here.
 */
const NOT_TRANSLATED: readonly [RegExp, string][] = [
  // Currency code, printed as it is on every AED amount.
  [/\bAED\b/g, "AED: the currency code"],
  // International bank account number: the name of the standard.
  [/\bIBAN\b/g, "IBAN: the bank account standard"],
  // Wage Protection System: the name of the scheme.
  [/\bWPS\b/g, "WPS: the Wage Protection System"],
  // The product's own name.
  [/\bMubinFlow\b/g, "MubinFlow: the product name"],
  // E-mail addresses are shown as they are.
  [/\S+@\S+/g, "e-mail addresses"],
  // Record codes of the form letters-dash-digits, such as PR-0001.
  [/\b[A-Za-z]+-\d+\b/g, "record codes such as PR-0001 and MT-0001"],
];

/**
 * Every string the demo data holds: the seed objects the pages render
 * (names, titles, subjects, labels). The view's own read functions are
 * called with no arguments, so text they build from the seed is in the
 * set too; a call that throws is not a read and is skipped.
 */
function seededStrings(source: DemoSource): Set<string> {
  const out = new Set<string>();
  const seen = new WeakSet<object>();
  const walk = (v: unknown, depth: number): void => {
    if (typeof v === "string") {
      const t = v.trim();
      if (t !== "") out.add(t);
      return;
    }
    if (typeof v === "function") {
      if (depth < 3) {
        try { walk(v(), depth + 1); } catch { /* not a read */ }
      }
      return;
    }
    if (typeof v !== "object" || v === null || depth > 6 ||
      seen.has(v)) return;
    seen.add(v);
    for (const x of Object.values(v)) walk(x, depth + 1);
  };
  walk(source.at({}), 0);
  return out;
}

const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*";
/** Dates and times the app's own date formatter writes in Latin script:
 * "30 Oct 2026", "Oct 30", "Oct 2026", "08:00". */
const FORMATTED: readonly RegExp[] = [
  new RegExp(`\\b\\d{1,2} ${MONTH}\\.?(?: \\d{4})?\\b`, "g"),
  new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:, \\d{4})?\\b`, "g"),
  new RegExp(`\\b${MONTH}\\.? \\d{4}\\b`, "g"),
  /\b\d{1,2}:\d{2}\b/g,
];

/** One pattern for every seeded string: the longest first, each only as
 * a whole run (not inside a longer Latin word). */
function seededPattern(seeded: ReadonlySet<string>): RegExp | null {
  const parts = [...seeded].filter((x) => /[A-Za-z]/.test(x))
    .sort((a, b) => b.length - a.length)
    .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (parts.length === 0) return null;
  return new RegExp(`(?<![A-Za-z])(?:${parts.join("|")})(?![A-Za-z])`,
    "g");
}

/**
 * The Latin runs of three or more letters that remain on the page. Per
 * visible text node: every seeded display string is removed (longest
 * first), then the named tokens, then the app's formatted dates and
 * times, then digits and punctuation. What is left must have no Latin
 * run; an Arabic sentence that embeds a seeded name or title passes,
 * and a hard-coded English label or template fragment still fails.
 */
function latinLeft(nodes: readonly string[],
  seeded: ReadonlySet<string>): string[] {
  const seed = seededPattern(seeded);
  const found: string[] = [];
  for (const node of nodes) {
    let rest = seed === null ? node : node.replace(seed, " ");
    for (const [token] of NOT_TRANSLATED) rest = rest.replace(token, " ");
    for (const date of FORMATTED) rest = rest.replace(date, " ");
    rest = rest.replace(/[\d\p{P}\p{S}]+/gu, " ");
    found.push(...(rest.match(/[A-Za-z]{3,}/g) ?? []));
  }
  return found;
}

/** Signs in as a seat: a base role with its permission grants. */
function AsSeat(p: { role: Role; grants: GrantId[];
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: p.grants, readOnly: false } as never);
    setReady(true);
  }, [dispatch, p.role, p.grants]);
  return ready ? <>{p.children}</> : null;
}

/** The five seats whose Home the page must draw in Arabic. The finance
 * seat is the finance officer's grant on an employee's own Home. */
const SEATS: readonly { seat: string; role: Role; grants: GrantId[] }[] = [
  { seat: "employee", role: "employee", grants: [] },
  { seat: "manager", role: "manager", grants: [] },
  { seat: "HR", role: "hr", grants: [] },
  { seat: "finance", role: "employee", grants: ["finance_officer"] },
  { seat: "GM", role: "gm", grants: [] },
];

/** The visible text nodes of a screen, each trimmed, none empty. */
function visibleNodes(root: Element): string[] {
  const out: string[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n !== null; n = w.nextNode()) {
    const t = (n.textContent ?? "").trim();
    if (t !== "") out.push(t);
  }
  return out;
}

async function drawn(el: HTMLElement): Promise<string[]> {
  await waitFor(() => {
    const words = (el.textContent ?? "").replace(/Loading/g, "").trim();
    if (el.querySelector("[aria-busy=true]") !== null ||
      words.length < 20) throw new Error("still drawing");
  }, { timeout: 20000, interval: 25 });
  return visibleNodes(el);
}

describe("no English words on an Arabic page", () => {
  it.each(SEATS)("Home for the $seat seat has no Latin words",
    async ({ role, grants }) => {
      localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
      const source = buildDemoSource();
      const seeded = seededStrings(source);
      await loadSources();
      location.hash = "#/home";
      const View = VIEWS.home as ComponentType<ViewProps>;
      const errors = vi.spyOn(console, "error").mockImplementation(
        () => undefined);
      const { container } = render(
        <LocaleProvider><DemoProvider source={source}>
          <ToastProvider><AsSeat role={role} grants={grants}>
            <RouteBoundary resetKey="home"><View rest={[]} />
            </RouteBoundary>
          </AsSeat></ToastProvider></DemoProvider></LocaleProvider>);
      const nodes = await drawn(container);
      errors.mockRestore();
      expect(document.documentElement.dir).toBe("rtl");
      expect(latinLeft(nodes, seeded)).toEqual([]);
      expect(nodes.join(" ")).toMatch(/[؀-ۿ]{3}/);
    }, 60000);

  it("Checks before pay has no Latin words", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    const source = buildDemoSource();
    const seeded = seededStrings(source);
    await loadSources();
    location.hash = "#/pay-run/gate";
    const route = parseHash("#/pay-run/gate");
    const View = (VIEWS[route.section] ?? VIEWS.home) as
      ComponentType<ViewProps>;
    const errors = vi.spyOn(console, "error").mockImplementation(
      () => undefined);
    const { container } = render(
      <LocaleProvider><DemoProvider source={source}>
        <ToastProvider><AsSeat role="hr" grants={[]}>
          <RouteBoundary resetKey="gate">
            <View rest={route.rest} />
          </RouteBoundary>
        </AsSeat></ToastProvider></DemoProvider></LocaleProvider>);
    const nodes = await drawn(container);
    errors.mockRestore();
    expect(latinLeft(nodes, seeded)).toEqual([]);
  }, 60000);

  it("the sign-in page has no Latin words", async () => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar" }));
    localStorage.removeItem("signedIn");
    const source = buildDemoSource();
    const seeded = seededStrings(source);
    await loadSources();
    const { container } = render(
      <LocaleProvider><DemoProvider source={source}>
        <ToastProvider>
          <SignIn onSignedIn={() => undefined} />
        </ToastProvider></DemoProvider></LocaleProvider>);
    const nodes = await drawn(container);
    expect(latinLeft(nodes, seeded)).toEqual([]);
  }, 60000);
});

describe("the Latin check itself", () => {
  const none = new Set<string>();
  it("lets the named tokens through and flags any other word", () => {
    expect(latinLeft(["AED 1,200 IBAN WPS MubinFlow PR-0001 MT-0001 " +
      "a@b.ae"], none)).toEqual([]);
    expect(latinLeft(["Demo: Pay run"], none))
      .toEqual(["Demo", "Pay", "run"]);
    expect(latinLeft(["نص عربي مع Ok"], none)).toEqual([]);
  });
  it("removes seeded strings and formatted dates, and no more", () => {
    const seeded = new Set(["Priya Nair", "Fatima Al Ketbi"]);
    expect(latinLeft(["Priya Nair"], seeded)).toEqual([]);
    expect(latinLeft(["يوقّعه Fatima Al Ketbi، 15 Oct 2026"], seeded))
      .toEqual([]);
    expect(latinLeft(["Priya Nair, due 30 Oct"], seeded))
      .toEqual(["due"]);
    expect(latinLeft(["Priyanka"], seeded)).toEqual(["Priyanka"]);
    expect(latinLeft(["Review the request"], seeded))
      .toEqual(["Review", "the", "request"]);
  });
});

describe("the leak check itself", () => {
  it("finds a key that shows and lets prose and addresses through", () => {
    expect(leaked("Save shell.search now")).toEqual(["shell.search"]);
    expect(leaked("see www.example.com and v1.2 and e.g. this")).toEqual([]);
  });
});
