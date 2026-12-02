import { cleanup, configure, render, screen, waitFor, fireEvent }
  from "@testing-library/react";
import { useEffect, useRef, useState, Suspense } from "react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { loadAbsenceFx } from "../../src/absence/load";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadPayFx } from "../../src/payfx/load";
import { loadPay } from "../../src/pay/load";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { PeopleList } from "../../src/people/PeopleList";
import { PeopleWorkspace } from "../../src/people/PeopleWorkspace";
import { Profile } from "../../src/people/Profile";
import { mayStartExit, canBeEnded } from "../../src/people/moves/exitAccess";
import { Endings } from "../../src/people/moves/Ending";
import { endingChain, chainOf } from "../../src/resign/flow";
import { settleWhen } from "../../src/resign/model";
import { noDaysText, wordsFor } from "../../src/time/more/LeaveFor";
import { M } from "../../src/time/more/words";
import { ToastProvider } from "../../src/ui/Toast";
import { d } from "../helpers/desk";

/*
 * Walk fix 12 (exit and leave wording). The exit action is offered only
 * to the seats that already open the Resignations screen; the wording
 * states the real rule; a no-working-days range says why.
 */

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);

// A DemoProvider test can leave the demo story in sessionStorage for the
// next test (see story-isolation.test.ts).
beforeEach(() => {
  sessionStorage.clear();
});
beforeAll(async () => {
  await Promise.all([loadAbsenceFx(), loadTimeSource(), loadExtras(),
    loadRunSource(), loadPayFx(), loadPay()]);
}, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const d0 = source.at({});

function Steps(p: { role: Role; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: React.ReactNode, role: Role = "hr") => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={role}>
          <Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

/** Open each "..." menu on the page until the End employment item shows. */
async function openEachMenu(): Promise<void> {
  await waitFor(() => expect(document.querySelector(
    'button[aria-haspopup="menu"]')).toBeTruthy());
  const menus = Array.from(document.querySelectorAll<HTMLButtonElement>(
    'button[aria-haspopup="menu"]'));
  for (const m of menus) {
    fireEvent.click(m);
    if (screen.queryByText("End employment") !== null) return;
  }
}

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

const activeId = d0.people.people().find((x) => x.status === "active")?.id
  ?? "";

describe("A: who may start an exit", () => {
  it("HR and the General manager, not read only, may start one", () => {
    expect(mayStartExit("hr", false)).toBe(true);
    expect(mayStartExit("gm", false)).toBe(true);
  });
  it("every other seat, and a read-only view, may not", () => {
    for (const role of ["employee", "manager", "it", "finance"]) {
      expect(mayStartExit(role, false)).toBe(false);
    }
    expect(mayStartExit("hr", true)).toBe(false);
    expect(mayStartExit("gm", true)).toBe(false);
  });
  it("only a person still employed can be ended", () => {
    expect(canBeEnded("active")).toBe(true);
    expect(canBeEnded("probation")).toBe(true);
    expect(canBeEnded("left")).toBe(false);
    expect(canBeEnded("joining")).toBe(false);
  });
  it("People: Record a leaver links to the existing flow for HR and GM",
    async () => {
      for (const role of ["hr", "gm"] as const) {
        show(<PeopleWorkspace />, role);
        const link = await screen.findByRole("link", {
          name: "Record a leaver" });
        expect(link.getAttribute("href")).toBe("#/people/moves/end");
        cleanup();
      }
      show(<PeopleList />, "hr");
      const table = await screen.findByRole("link", {
        name: "Record a leaver" });
      expect(table.getAttribute("href")).toBe("#/people/moves/end");
      cleanup();
    }, SLOW);
  it("People: no Record a leaver for a manager, IT or an employee",
    async () => {
      for (const role of ["manager", "it", "employee"] as const) {
        show(<PeopleWorkspace />, role);
        await waitFor(() => expect(document.body.textContent?.length ?? 0)
          .toBeGreaterThan(40));
        expect(screen.queryByRole("link", { name: "Record a leaver" }))
          .toBeNull();
        cleanup();
      }
    }, SLOW);
  it("record: More actions offers End employment for HR, not for IT",
    async () => {
      show(<Profile id={activeId} />, "hr");
      await openEachMenu();
      expect(screen.getByText("End employment")).toBeTruthy();
      cleanup();
      show(<Profile id={activeId} />, "it");
      await waitFor(() => expect(document.body.textContent?.length ?? 0)
        .toBeGreaterThan(40));
      await openEachMenu();
      expect(screen.queryByText("End employment")).toBeNull();
    }, SLOW);
  it("the ending form opens with the person already chosen", async () => {
    show(<Endings preId={activeId} />, "hr");
    await waitFor(() => expect(document.querySelector("dialog[open] select"))
      .toBeTruthy());
    const who = document.querySelector("dialog[open] select") as
      HTMLSelectElement;
    expect(who.value).toBe(activeId);
  }, SLOW);
});

