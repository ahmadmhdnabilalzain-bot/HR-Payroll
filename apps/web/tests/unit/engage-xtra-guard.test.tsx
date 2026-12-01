/**
 * Refusal by URL for the two Engagement extras (Polls, Recognition points).
 * A seat that may not open a page is refused at two layers, and each test
 * here holds one of them:
 *   - the shell's one route guard, `mayOpen` (nav/registry.ts), which App
 *     checks before it draws any view (a "shell" test);
 *   - the page's own role check, drawn through EngageView with the switch
 *     on (a "page" test: the heading reads "Not available").
 * Seats: hr, gm, manager, employee, it. Every refused seat is named in its
 * test; the HR or GM positive control shows the guard lets the right seat in.
 *
 *   engage/poll-builder          HR only        (gm, manager, employee, it)
 *   engage/poll-builder/<id>     HR only        (on a seeded draft poll)
 *   engage/rewards              HR only        (gm, manager, employee, it)
 *   engage/points-report         HR, GM, mgr   (employee, it)
 *   engage-extras (Setup)        HR, GM only    (manager, employee, it)
 *   any extra page, switch off   refused for every seat, HR included
 */
import { cleanup, render, screen } from "@testing-library/react";
import { type ReactNode, useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import type { AreaRoute } from "../../src/nav/types";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { EngageView } from "../../src/engage/EngageView";
import { XtraSwitches } from "../../src/engage/xtra/Switches";
import type { Poll } from "../../src/engage/polls/types";
import { resetXtra } from "../../src/engage/xtra/mirror";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

const ROLES: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
const AS_OF = "2026-11-01";
const NOT = "Not available";

/** A draft poll, seeded so the builder has a real id to open. */
const DRAFT: Poll = { id: "pl-guard-1",
  question: "Which lunch tool do we keep?", options: ["Lunch", "Other"],
  kind: "single", audience: { kind: "company" }, anonymous: true,
  minGroup: 5, opensOn: AS_OF, closesOn: "2026-11-15", closedNow: false,
  status: "draft", shareWith: "author", createdBy: "emp-010" };

/**
 * Sets the switches (HR's reducer turns them on; DemoProvider mirrors them
 * into the screens) and, when asked, seeds one draft poll. Both happen
 * before the seat signs in, so the page draws on the first render.
 */
function Seed({ on, draft, children }: { on: boolean; draft: boolean;
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (on) {
      for (const feature of ["polls", "points"]) {
        dispatch({ type: "xtra-switch", feature, on: true, by: "emp-010",
          role: "hr", at: AS_OF } as never);
      }
    }
    if (draft) {
      const save = { type: "poll-save", op: "save", def: DRAFT, today: AS_OF };
      dispatch(save as never);
    }
    setReady(true);
  }, [dispatch, on, draft]);
  return ready ? <>{children}</> : null;
}

interface Opts { draft?: boolean; on?: boolean }

/** The engage view for a seat at a route, with the switches on by default. */
const show = (rest: string[], role: Role, o: Opts = {}) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Seed on={o.on ?? true} draft={o.draft ?? false}>
          <As role={role}><EngageView rest={rest} /></As>
        </Seed>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

/** The shell's guard for a seat and a route, as App calls it. */
const shellOpens = (role: Role, route: AreaRoute): boolean =>
  mayOpen(seatOf({ role, seatGrants: [], readOnly: false }), route);

const others = (keep: readonly Role[]): Role[] =>
  ROLES.filter((r) => !keep.includes(r));

afterEach(() => {
  cleanup();
  resetXtra();
});

describe("poll builder: HR only, by URL", () => {
  for (const role of others(["hr"])) {
    it(`refuses ${role} at engage/poll-builder (page and shell)`, async () => {
      show(["poll-builder"], role);
      expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
      expect(shellOpens(role, { section: "engage",
        rest: ["poll-builder"] })).toBe(false);
    });

    it(`refuses ${role} at engage/poll-builder/<id> on a real draft`,
      async () => {
        show(["poll-builder", "pl-guard-1"], role, { draft: true });
        expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
        expect(screen.queryByDisplayValue(DRAFT.question)).toBeNull();
        expect(shellOpens(role, { section: "engage",
          rest: ["poll-builder", "pl-guard-1"] })).toBe(false);
      });
  }

  it("lets HR open the builder (positive control)", async () => {
    show(["poll-builder"], "hr");
    expect(await screen.findByRole("heading", { name: "Poll builder" }))
      .toBeTruthy();
    expect(shellOpens("hr", { section: "engage",
      rest: ["poll-builder"] })).toBe(true);
  });

  it("lets HR open the seeded draft by id (positive control)", async () => {
    show(["poll-builder", "pl-guard-1"], "hr", { draft: true });
    expect(await screen.findByDisplayValue(DRAFT.question)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: NOT })).toBeNull();
  });
});

describe("rewards catalogue: HR only, by URL", () => {
  for (const role of others(["hr"])) {
    it(`refuses ${role} at engage/rewards (page and shell)`, async () => {
      show(["rewards"], role);
      expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
      expect(screen.queryByRole("heading", { name: "Rewards catalogue" }))
        .toBeNull();
      expect(shellOpens(role, { section: "engage", rest: ["rewards"] }))
        .toBe(false);
    });
  }

  it("lets HR open the catalogue (positive control)", async () => {
    show(["rewards"], "hr");
    expect(await screen.findByRole("heading", { name: "Rewards catalogue" }))
      .toBeTruthy();
    expect(shellOpens("hr", { section: "engage", rest: ["rewards"] }))
      .toBe(true);
  });
});

describe("points report: HR, General manager and manager", () => {
  for (const role of others(["hr", "gm", "manager"])) {
    it(`refuses ${role} at engage/points-report (page and shell)`,
      async () => {
        show(["points-report"], role);
        expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
        expect(shellOpens(role, { section: "engage",
          rest: ["points-report"] })).toBe(false);
      });
  }

  it("lets HR, GM and manager open the report (positive controls)",
    async () => {
      for (const role of ["hr", "gm", "manager"] as const) {
        const view = show(["points-report"], role);
        expect(await screen.findByRole("heading", { name: "Points report" }))
          .toBeTruthy();
        expect(shellOpens(role, { section: "engage",
          rest: ["points-report"] })).toBe(true);
        view.unmount();
      }
    });
});

describe("engagement extras Setup page: HR and GM only, by URL", () => {
  // The route has one segment, which the shell's guard does not cover, so
  // the page itself refuses the other seats (XtraSwitches).
  const setup = (role: Role) => render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}><XtraSwitches /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);

  for (const role of others(["hr", "gm"])) {
    it(`refuses ${role} at engage-extras, with no switch to flip`, async () => {
      setup(role);
      expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
      expect(screen.queryAllByRole("button")).toHaveLength(0);
    });
  }

  for (const role of ["hr", "gm"] as const) {
    it(`lets ${role} open the Setup page (positive control)`, () => {
      setup(role);
      expect(screen.queryByRole("heading", { name: NOT })).toBeNull();
      expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
    });
  }
});

describe("a switch that is off refuses its pages, HR included", () => {
  it("refuses HR at rewards while points is off", async () => {
    show(["rewards"], "hr", { on: false });
    expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
  });

  it("refuses HR at poll-builder while polls is off", async () => {
    show(["poll-builder"], "hr", { on: false });
    expect(await screen.findByRole("heading", { name: NOT })).toBeTruthy();
  });
});
