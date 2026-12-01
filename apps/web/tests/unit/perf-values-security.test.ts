// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { createElement as h, Fragment, type ReactNode, useEffect, useRef,
  useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi }
  from "vitest";
import { App } from "../../src/App";
import { buildDemoData } from "../../src/demo/data/adapter";
import { loadDemoSource } from "../../src/demo/data/load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import type { DemoSource } from "../../src/demo/data/types";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { PERF_IDS } from "../../src/perf/switches/mirror";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Refusal by URL for core values. Each test opens a route hash
 * in the whole app as one seat and reads the page. A seat that may not
 * open the page must see the shell's "not for you" page (or, for one
 * plan it may not see, the "does not exist" page), never the plan. The
 * same route is opened as a seat that may, so the refusal is not vacuous.
 */
const REFUSED = /This page is (for |outside)/;

beforeAll(async () => {
  vi.stubGlobal("ResizeObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
  vi.stubGlobal("scrollTo", () => undefined);
  const d = HTMLDialogElement.prototype;
  if (typeof d.showModal !== "function") {
    d.showModal = function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    };
    d.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
  }
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: false, media: q,
    onchange: null, addListener: () => undefined,
    removeListener: () => undefined, addEventListener: () => undefined,
    removeEventListener: () => undefined, dispatchEvent: () => false }));
  source = await loadDemoSource();
  await loadRunSource();
}, 60_000);
afterAll(() => vi.unstubAllGlobals());

let source: DemoSource;
afterEach(() => {
  cleanup();
  localStorage.clear();
  location.hash = "";
});

type Prep = (dispatch: (a: never) => void) => void;

/** Signs in as HR, turns every extra on and runs `prep` as HR, then
 * signs in as the seat. The seat's role decides what the shell shows. */
function Staged(p: { role: Role; prep: Prep; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const d = dispatch as unknown as (a: unknown) => void;
    d({ type: "sign-in", role: "hr", meId: null, grants: [] } as never);
    for (const feature of PERF_IDS) {
      d({ type: "perf-switch", feature, on: true, by: "hr", role: "hr",
        at: "2026-12-01" } as never);
    }
    p.prep(d);
    d({ type: "sign-in", role: p.role, meId: null, grants: [] } as never);
    setReady(true);
  }, [dispatch, p]);
  return ready ? h(Fragment, null, p.children) : null;
}

/** Opens `hash` as `role` in the whole app and returns the page text. */
async function open(role: Role, hash: string, prep: Prep = () => {}) {
  location.hash = hash;
  render(h(LocaleProvider, { children: h(ThemeProvider, { children:
    h(DemoProvider, { source, children: h(ToastProvider, { children:
      h(Staged, { role, prep, children: h(App, null) }) }) }) }) }));
  await waitFor(() => {
    const text = document.querySelector("main")?.textContent ?? "";
    if (text.trim() === "") throw new Error("the page is not drawn yet");
  }, { timeout: 15000 });
  await act(() => new Promise((r) => setTimeout(r, 300)));
  return document.querySelector("main")?.textContent ?? "";
}


describe("core values, by URL", () => {
  it("IT is refused the values list", async () => {
    const text = await open("it", "#/perf-values");
    expect(text).toMatch(REFUSED);
  }, 30_000);

  it("HR, the GM, a manager and an employee read the list", async () => {
    for (const role of ["hr", "gm", "manager", "employee"] as const) {
      const text = await open(role, "#/perf-values");
      expect(text, role).not.toMatch(REFUSED);
      cleanup();
    }
  }, 90_000);
});

describe("the values report, by URL", () => {
  it("an employee and IT are refused the report", async () => {
    for (const role of ["employee", "it"] as const) {
      const text = await open(role, "#/perf-values/report");
      expect(text, role).toMatch(REFUSED);
      cleanup();
    }
  }, 60_000);

  it("HR, the GM and a manager open the report", async () => {
    for (const role of ["hr", "gm", "manager"] as const) {
      const text = await open(role, "#/perf-values/report");
      expect(text, role).not.toMatch(REFUSED);
      cleanup();
    }
  }, 90_000);
});

describe("managing the values, by URL", () => {
  it("a manager, an employee and IT are refused the manage page",
    async () => {
      for (const role of ["manager", "employee", "it"] as const) {
        const text = await open(role, "#/perf-values/manage");
        expect(text, role).toMatch(REFUSED);
        cleanup();
      }
    }, 90_000);

  it("HR and the GM open the manage page", async () => {
    for (const role of ["hr", "gm"] as const) {
      const text = await open(role, "#/perf-values/manage");
      expect(text, role).not.toMatch(REFUSED);
      cleanup();
    }
  }, 60_000);
});
