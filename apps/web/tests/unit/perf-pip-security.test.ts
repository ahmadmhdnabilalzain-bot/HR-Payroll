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
 * Refusal by URL for the improvement plans. Each test opens a route hash
 * in the whole app as one seat and reads the page. A seat that may not
 * open the page must see the shell's "not for you" page (or, for one
 * plan it may not see, the "does not exist" page), never the plan. The
 * same route is opened as a seat that may, so the refusal is not vacuous.
 */
const REFUSED = /This page is (for |outside)/;
const MISSING = /This page does not exist/;
const REASON = "Missed the sales target for two quarters.";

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

/** The people the demo stands for, and two employees who are neither. */
function people() {
  const d = buildDemoData();
  const P = d.people.personas();
  const taken = Object.values(P);
  const others = d.employees().map((e) => e.id)
    .filter((id) => !taken.includes(id));
  return { P, other1: others[0] ?? "", other2: others[1] ?? "",
    asOf: d.people.asOf };
}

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

/** The plans: 1 is for someone else under another manager (no persona
 * of the demo is its employee or its line manager); 2 is the demo's own
 * employee under the demo's own line manager. */
function planPrep(): Prep {
  const { P, other1, other2, asOf } = people();
  return (d) => {
    for (const [employeeId, managerId] of [[other1, other2],
      [P.employeeId, P.managerId]]) {
      d({ type: "pip-open", employeeId, managerId, reason: REASON,
        startOn: "2026-10-01", support: [], by: P.hrId, role: "hr",
        at: asOf } as never);
    }
  };
}

describe("the improvement plans list, by URL", () => {
  it("HR, the GM and the line manager open the list", async () => {
    for (const role of ["hr", "gm", "manager"] as const) {
      const text = await open(role, "#/perf-pip", planPrep());
      expect(text, role).not.toMatch(REFUSED);
      cleanup();
    }
  }, 60_000);

  it("an employee is refused the list", async () => {
    const text = await open("employee", "#/perf-pip", planPrep());
    expect(text).toMatch(REFUSED);
    expect(text).not.toContain(REASON);
  }, 30_000);

  it("IT is refused the list", async () => {
    const text = await open("it", "#/perf-pip", planPrep());
    expect(text).toMatch(REFUSED);
    expect(text).not.toContain(REASON);
  }, 30_000);
});

describe("one improvement plan, by URL", () => {
  it("HR and the GM open a plan on anyone", async () => {
    for (const role of ["hr", "gm"] as const) {
      const text = await open(role, "#/perf-pip/1", planPrep());
      expect(text, role).toContain(REASON);
      cleanup();
    }
  }, 60_000);

  it("the employee the plan is about, and their line manager, open it",
    async () => {
      const own = await open("employee", "#/perf-pip/2", planPrep());
      expect(own).toContain(REASON);
      cleanup();
      const lead = await open("manager", "#/perf-pip/2", planPrep());
      expect(lead).toContain(REASON);
    }, 60_000);

  it("an employee who is not on the plan is refused it as missing",
    async () => {
      const text = await open("employee", "#/perf-pip/1", planPrep());
      expect(text).toMatch(MISSING);
      expect(text).not.toContain(REASON);
    }, 30_000);

  it("a manager who is not the plan's line manager is refused it",
    async () => {
      const text = await open("manager", "#/perf-pip/1", planPrep());
      expect(text).toMatch(MISSING);
      expect(text).not.toContain(REASON);
    }, 30_000);

  it("IT is refused the plan as missing", async () => {
    const text = await open("it", "#/perf-pip/1", planPrep());
    expect(text).toMatch(MISSING);
    expect(text).not.toContain(REASON);
  }, 30_000);
});
