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
 * Refusal by URL for continuous feedback. Each test opens a route hash
 * in the whole app as one seat and reads the page. A seat that may not
 * open the page must see the shell's "not for you" page (or, for one
 * plan it may not see, the "does not exist" page), never the plan. The
 * same route is opened as a seat that may, so the refusal is not vacuous.
 */
const REFUSED = /This page is (for |outside)/;
const MISSING = /This page does not exist/;
const TEXT = "Keep leading the Monday stand-up.";
const NOT_HERE = /There is nothing to report here\./;
const HR_ONLY = /Only HR can read concerns\./;
const NOT_WAITING = /This request is not waiting for you\./;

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

/** The demo's own seats, and one other employee who reports to none of
 * the demo's seats. */
function people() {
  const d = buildDemoData();
  const P = d.people.personas();
  const taken = Object.values(P);
  const others = d.employees().map((e) => e.id)
    .filter((id) => !taken.includes(id));
  const lineOf = (id: string): string | null =>
    d.grades.reportsTo(id)?.manager?.employeeId ?? null;
  // Not a report of any seat the tests use, so no seat reads its praise.
  const seats = [P.managerId, P.gmId, P.hrId, P.itId];
  const notUnder = others.find((id) => {
    const m = lineOf(id);
    return m === null || !seats.includes(m);
  }) ?? "";
  return { P, other: notUnder, asOf: d.people.asOf };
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

/** HR gives praise to `other` (visible to HR and their line manager),
 * and HR asks the demo's employee for feedback. */
function feedbackPrep(): Prep {
  const { P, other, asOf } = people();
  return (d) => {
    d({ type: "fb-give", by: P.hrId, at: asOf, to: other,
      kind: "praise", text: TEXT, valueIds: [], goalId: null,
      visibility: "manager" } as never);
    d({ type: "fb-request", by: P.hrId, at: asOf,
      askedIds: [P.employeeId], question: "What should I keep doing?" } as
      never);
  };
}

describe("the feed, by URL", () => {
  it("everyone but IT opens their own feed", async () => {
    for (const role of ["hr", "gm", "manager", "employee"] as const) {
      const text = await open(role, "#/perf-feedback", feedbackPrep());
      expect(text, role).not.toMatch(REFUSED);
      cleanup();
    }
  }, 90_000);

  it("IT is refused the feed", async () => {
    const text = await open("it", "#/perf-feedback", feedbackPrep());
    expect(text).toMatch(REFUSED);
  }, 30_000);
});

describe("give, ask and reply, by URL", () => {
  for (const hash of ["#/perf-feedback/give", "#/perf-feedback/ask"]) {
    it(`${hash}: IT is refused`, async () => {
      const text = await open("it", hash, feedbackPrep());
      expect(text).toMatch(REFUSED);
    }, 30_000);

    it(`${hash}: HR, the GM, a manager and an employee open it`,
      async () => {
        for (const role of ["hr", "gm", "manager", "employee"] as const) {
          const text = await open(role, hash, feedbackPrep());
          expect(text, role).not.toMatch(REFUSED);
          cleanup();
        }
      }, 90_000);
  }

  it("a reply to a request is refused to a seat it was not asked of",
    async () => {
      const text = await open("it", "#/perf-feedback/reply/2",
        feedbackPrep());
      expect(text).toMatch(REFUSED);
      expect(text).not.toMatch(NOT_WAITING);
    }, 30_000);

  for (const role of ["hr", "gm", "manager"] as const) {
    it(`${role} was not asked, so is refused the reply to request 2`,
      async () => {
        const text = await open(role, "#/perf-feedback/reply/2",
          feedbackPrep());
        expect(text).toMatch(NOT_WAITING);
      }, 30_000);
  }

  it("the employee the request was asked of may reply to it", async () => {
    const text = await open("employee", "#/perf-feedback/reply/2",
      feedbackPrep());
    expect(text).not.toMatch(NOT_WAITING);
  }, 30_000);

  it("a seat the request was not asked of gets no reply form", async () => {
    for (const role of ["hr", "gm", "manager"] as const) {
      const text = await open(role, "#/perf-feedback/reply/2",
        feedbackPrep());
      expect(text, role).toMatch(NOT_WAITING);
      expect(text, role).not.toContain("What should I keep doing?");
      cleanup();
    }
  }, 90_000);
});

describe("reporting an entry, by URL", () => {
  const entry = "#/perf-feedback/report/entry/1";
  it("HR may report the entry, the one who may read it", async () => {
    const text = await open("hr", entry, feedbackPrep());
    expect(text).not.toMatch(NOT_HERE);
  }, 30_000);

  for (const role of ["employee", "manager", "gm", "it"] as const) {
    it(`${role} may not read the entry, so is refused the report`,
      async () => {
        const text = await open(role, entry, feedbackPrep());
        expect(text).toMatch(role === "it" ? REFUSED : NOT_HERE);
        expect(text).not.toContain(TEXT);
      }, 30_000);
  }
});

describe("a person's feed, by URL", () => {
  it("HR reads the praise given to the person", async () => {
    const { other } = people();
    const text = await open("hr", `#/perf-feedback/person/${other}`,
      feedbackPrep());
    expect(text).toContain(TEXT);
  }, 30_000);

  for (const role of ["employee", "gm", "it"] as const) {
    it(`${role} does not read another person's praise`, async () => {
      const { other } = people();
      const text = await open(role, `#/perf-feedback/person/${other}`,
        feedbackPrep());
      expect(text).not.toContain(TEXT);
    }, 30_000);
  }
});

describe("HR's concerns, by URL", () => {
  it("HR opens the concerns page", async () => {
    const text = await open("hr", "#/perf-feedback/concerns",
      feedbackPrep());
    expect(text).not.toMatch(REFUSED);
    expect(text).toContain("No concerns filed.");
  }, 30_000);

  for (const role of ["gm", "manager", "employee", "it"] as const) {
    it(`${role} is refused the concerns page`, async () => {
      const text = await open(role, "#/perf-feedback/concerns",
        feedbackPrep());
      expect(text).toMatch(REFUSED);
      expect(text).not.toMatch(HR_ONLY);
    }, 30_000);
  }
});
