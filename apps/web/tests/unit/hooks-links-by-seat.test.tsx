// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect,
  it, vi } from "vitest";
import { App } from "../../src/App";
import { loadDemoSource } from "../../src/demo/data/load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ALL_AREAS } from "../../src/nav/areas";
import { isReachable } from "../../src/nav/registry";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ToastProvider } from "../../src/ui/Toast";

/**
 * No page links to the Webhooks list for a seat the list refuses. The
 * IT manager is refused the list by address (setup/access/hookGate), so
 * the four pages that linked to it (home tile, monitor rules, Setup
 * WhatsApp, Setup API keys) show no link for IT. HR and the General
 * manager, who open the list, keep the link on the Setup pages.
 */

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
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q,
    onchange: null, addListener: () => undefined,
    removeListener: () => undefined, addEventListener: () => undefined,
    removeEventListener: () => undefined, dispatchEvent: () => false }));
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  localStorage.setItem("opening", "seen");
});
afterEach(() => {
  cleanup();
  resetFeatures();
});

const FOUR = ["#/home", "#/monitor/rules", "#/setup/more/whatsapp",
  "#/setup/connections/keys"];
const SETUP = ["#/setup/more/whatsapp", "#/setup/connections/keys"];

/** Signs in as a seat, opens the page and lets it draw. */
async function open(seat: Role, page: string): Promise<HTMLElement> {
  localStorage.setItem("signedIn", seat);
  location.hash = page;
  const [source] = await Promise.all([loadDemoSource(), loadRunSource()]);
  render(
    <LocaleProvider>
      <ThemeProvider>
        <DemoProvider source={source}>
          <ToastProvider><App /></ToastProvider>
        </DemoProvider>
      </ThemeProvider>
    </LocaleProvider>);
  await act(() => new Promise((r) => setTimeout(r, 2500)));
  return document.body;
}

/** The registry area with this id. */
function area(id: string) {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
}

/** Every link on the page that goes to the Webhooks list. */
function hooksLinks(body: HTMLElement): string[] {
  return [...body.querySelectorAll("a")].map((a) =>
    a.getAttribute("href") ?? "")
    .filter((h) => h.includes("connections/hooks"));
}

describe("the IT seat is shown no link to the Webhooks list", () => {
  for (const page of FOUR) {
    it(`no link on ${page}`, async () => {
      const body = await open("it", page);
      expect(hooksLinks(body)).toEqual([]);
    }, 40000);
  }
});

describe("HR and the General manager keep the link on the Setup pages",
  () => {
    for (const seat of ["hr", "gm"] as const) {
      for (const page of SETUP) {
        it(`${seat} sees the link on ${page}`, async () => {
          const body = await open(seat, page);
          expect(hooksLinks(body).length).toBeGreaterThan(0);
        }, 40000);
      }
    }
  });

describe("the navigation lists the webhook pages per seat", () => {
  it("IT is not listed the Webhooks list, with or without the switch",
    () => {
      for (const on of [false, true]) {
        mirrorFeatures({ ...FEATURE_OFF, webhooks: on });
        expect(isReachable(area("setup.hooks"), "it")).toBe(false);
        expect(isReachable(area("setup.hook-events"), "it")).toBe(false);
        expect(isReachable(area("setup.hook-add"), "it")).toBe(false);
      }
    });

  it("HR and the General manager are listed the Webhooks list", () => {
    mirrorFeatures({ ...FEATURE_OFF, webhooks: true });
    for (const seat of ["hr", "gm"] as const) {
      expect(isReachable(area("setup.hooks"), seat)).toBe(true);
      expect(isReachable(area("setup.hook-events"), seat)).toBe(true);
      expect(isReachable(area("setup.hook-add"), seat)).toBe(true);
    }
  });
});
