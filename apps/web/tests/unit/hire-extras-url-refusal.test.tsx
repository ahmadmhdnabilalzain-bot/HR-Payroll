// @vitest-environment jsdom
/**
 * Refusal by URL for the hiring extras. A typed or bookmarked route that
 * a seat may not open shows the "outside your view" refusal page, never
 * the feature's own page.
 *
 * Two layers are tested:
 *  - the pure rule, `mayOpen` (nav/registry.ts, the same call App.tsx
 *    makes as `mayOpen(seatOf(state), route)`), for every route and
 *    every seat, with the switch on or off;
 *  - the rendered App, with every hiring switch ON, for every refused
 *    route and seat: the refusal heading shows and the page's own
 *    heading does not.
 *
 * What a rendered case catches: the page's content appearing for a seat
 * that may not open it. The App-level guard is one line. Most pages
 * also refuse in their own component (the stage editor, the internal
 * jobs view, the job boards list, the verify orders view, the internal
 * settings), so removing only the App guard does not fail a rendered
 * case on those pages; removing the App guard AND the page guard does.
 * The `mayOpen` cases below fail when the registry rule for a route
 * goes. The switches page (`#/hire-extras`) has no guard of its own, so
 * its rendered cases fail when the App guard goes. The video link has no
 * route: see its access-function block at the foot of this file.
 */
import { act, cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect,
  it, vi } from "vitest";
import { App } from "../../src/App";
import { buildDemoData } from "../../src/demo/data/adapter";
import { loadDemoSource } from "../../src/demo/data/load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { parseHash } from "../../src/demo/route";
import { DemoProvider, INITIAL, reduce, useDemo, type DemoState,
  type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { mayOpen } from "../../src/nav/registry";
import { HIREPLUS_IDS, resetHireplus } from "../../src/hireplus/mirror";
import { candViews, intViews } from "../../src/recruiting/log";
import { reqViews } from "../../src/recruiting/reqs";
import type { RecOp } from "../../src/demo/recruiting-state";
import { linkRights } from "../../src/videomeet/access";
import { connectorLink } from "../../src/videomeet/connector";
import { ThemeProvider } from "../../src/theme/ThemeProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

const dd = buildDemoData();

const SEATS: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];

/** The routes of the six hiring extras, with the seats that may open
 * each. The `ok` lists come from each feature's areas.ts and access.ts. */
interface Case {
  name: string;
  url: string;
  section: string;
  ok: readonly Role[];
  /** The page's own heading, asserted absent for a refused seat. */
  page: string;
  /** True when a control render by HR (the page is live) is checked. */
  control: boolean;
}

const ROUTES: readonly Case[] = [
  { name: "stage editor", url: "#/hire-stages", section: "hire-stages",
    ok: ["hr", "gm"], page: "Hiring stages", control: true },
  { name: "internal board", url: "#/internal-jobs",
    section: "internal-jobs", ok: ["hr", "gm", "manager", "employee"],
    page: "Internal job board", control: true },
  { name: "internal position", url: "#/internal-jobs/req-1",
    section: "internal-jobs", ok: ["hr", "gm", "manager", "employee"],
    page: "Internal job board", control: false },
  { name: "internal board settings", url: "#/internal-jobs/settings",
    section: "internal-jobs", ok: ["hr", "gm"],
    page: "Internal job board settings", control: true },
  { name: "job boards list", url: "#/job-boards", section: "job-boards",
    ok: ["hr", "gm"], page: "Job boards (Demo connectors)",
    control: true },
  { name: "job boards report", url: "#/job-boards/report",
    section: "job-boards", ok: ["hr", "gm"], page: "Report by board",
    control: true },
  { name: "job board position", url: "#/job-boards/req-1",
    section: "job-boards", ok: ["hr", "gm"],
    page: "Job boards (Demo connectors)", control: false },
  { name: "verify order list", url: "#/verify-orders",
    section: "verify-orders", ok: ["hr"], page: "Background check orders",
    control: true },
  { name: "verify order", url: "#/verify-orders/ord-1",
    section: "verify-orders", ok: ["hr"], page: "Background check orders",
    control: false },
  { name: "candidate tags", url: "#/people/recruiting/tags",
    section: "people", ok: ["hr", "gm", "manager"], page: "Candidate tags",
    control: true },
  { name: "hiring extras switches", url: "#/hire-extras",
    section: "hire-extras", ok: ["hr", "gm"], page: "Hiring extras",
    control: true },
];

/* ---------- 1. The rule: mayOpen, for every route and seat ---------- */

describe("mayOpen by URL: each route, each seat", () => {
  for (const c of ROUTES) {
    for (const role of SEATS) {
      const want = c.ok.includes(role);
      it(`${c.name}: ${role} ${want ? "may open" : "is refused"}`, () => {
        const r = parseHash(c.url);
        expect(r.section).toBe(c.section);
        expect(mayOpen(role, r)).toBe(want);
      });
    }
  }
});

/* ---------- 2. The rendered App, every switch ON ---------- */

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
  localStorage.clear();
  localStorage.setItem("opening", "seen");
  document.documentElement.lang = "en";
  document.documentElement.dir = "ltr";
  location.hash = "#/home";
});
afterEach(() => {
  cleanup();
  resetHireplus();
});

/** Turns every hiring switch on (as HR), then signs in the seat under
 * test before its children mount. */
function Seat(p: { role: Role; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    for (const feature of HIREPLUS_IDS) {
      dispatch({ type: "hireplus-switch", feature, on: true,
        by: personFor(dd, "hr"), role: "hr", at: dd.people.asOf });
    }
    dispatch({ type: "sign-in", role: p.role, meId: null });
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? <>{p.children}</> : null;
}

async function openAs(url: string, role: Role): Promise<void> {
  location.hash = url;
  const [source] = await Promise.all([loadDemoSource(), loadRunSource()]);
  render(
    <LocaleProvider>
      <ThemeProvider>
        <DemoProvider source={source}>
          <ToastProvider>
            <Seat role={role}><App /></Seat>
          </ToastProvider>
        </DemoProvider>
      </ThemeProvider>
    </LocaleProvider>);
  await act(() => new Promise((r) => setTimeout(r, 300)));
}

/** The refusal page's heading: "This page is outside your view." or
 * "This page is for <who>" (shell/Outside.tsx). */
const REFUSAL = /^(This page is outside your view\.|This page is for .+)$/;

describe("a refused seat gets the refusal page, by URL", () => {
  for (const c of ROUTES) {
    for (const role of SEATS) {
      if (c.ok.includes(role)) continue;
      it(`${c.name}: ${role} sees the refusal, not the page`, async () => {
        await openAs(c.url, role);
        expect(await screen.findByRole("heading", { level: 1,
          name: REFUSAL })).toBeTruthy();
        expect(screen.queryByRole("heading", { name: c.page })).toBeNull();
      }, 30000);
    }
  }
});

describe("control: HR opens each live page by URL", () => {
  for (const c of ROUTES.filter((x) => x.control)) {
    it(`${c.name}: HR sees the page`, async () => {
      await openAs(c.url, "hr");
      expect(await screen.findByRole("heading", { name: c.page }))
        .toBeTruthy();
    }, 30000);
  }
});

/* ---------- 3. Video links: no route, the access function ---------- */

/* The video link lives inside an interview screen, so there is no URL.
 * Its rule is `linkRights` (videomeet/access.ts). Built the same way as
 * the videomeet tests: one interview booked with a connector link. */
const asSeatOf = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const bookRec = (link: string): RecOp => ({ kind: "interview-book",
  candId: "cand-006", stageName: "Screening call", iso: "2026-10-29",
  time: "10:30", panelIds: [personFor(dd, "manager")], meetingLink: link,
  notify: true });
const booked = reduce(asSeatOf(INITIAL, "hr"), { type: "rec",
  op: bookRec(connectorLink("rint-1")), by: personFor(dd, "hr"),
  role: "hr", on: dd.hiring.asOf });
const interview = intViews(dd, booked).find((i) => i.id === "rint-1")!;

describe("video interview link: its access function", () => {
  it("has a booked interview to test against", () => {
    expect(interview).toBeDefined();
    expect(candViews(dd, booked).length).toBeGreaterThan(0);
    expect(reqViews(dd, booked).length).toBeGreaterThan(0);
  });

  for (const role of ["hr", "gm", "manager"] as Role[]) {
    it(`${role} sees the video link`, () => {
      expect(linkRights(dd, asSeatOf(booked, role), interview).see)
        .toBe(true);
    });
  }

  for (const role of ["employee", "it"] as Role[]) {
    it(`${role} is refused the video link`, () => {
      expect(linkRights(dd, asSeatOf(booked, role), interview).see)
        .toBe(false);
    });
  }
});
