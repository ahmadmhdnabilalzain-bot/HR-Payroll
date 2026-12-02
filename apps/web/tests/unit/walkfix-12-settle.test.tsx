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

describe("B: what happens next, and the estimate label", () => {
  const en = createT("en");
  const ar = createT("ar");
  it("employee resignation: the settlement waits for HR to accept",
    () => {
      const chain = chainOf({ employeeId: "e1", managerId: "m1",
        hrId: "hr1", gmId: "gm1" });
      expect(settleWhen({ chain }, en)).toBe("The final settlement is " +
        "worked out once HR accepts the resignation.");
    });
  it("an ending HR records: the settlement waits for the General manager",
    () => {
      expect(settleWhen({ chain: endingChain("gm1") }, en)).toBe("The " +
        "final settlement is worked out once the General manager signs " +
        "off the resignation.");
    });
  it("the Arabic says the same rule in Arabic", () => {
    const chain = chainOf({ employeeId: "e1", managerId: "m1",
      hrId: "hr1", gmId: "gm1" });
    const text = settleWhen({ chain }, ar);
    expect(text).not.toBe(settleWhen({ chain }, en));
    expect(text).toContain("الموارد البشرية");
  });
});

