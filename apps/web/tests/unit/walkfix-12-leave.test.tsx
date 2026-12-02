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

describe("C: Record leave wording and the no-working-days reason", () => {
  it("the page, the button and the toast say sent for a decision", () => {
    expect(M.record.lede).toContain("sent to their manager for a decision");
    expect(M.record.submit).toBe("Send to their manager for a decision");
    expect(M.record.sent("Mariam Al Suwaidi")).toBe("Sent to Mariam " +
      "Al Suwaidi for a decision");
  });
  it("the row says Waiting for the named manager", () => {
    expect(M.record.waitingFor("Mariam Al Suwaidi")).toBe("Waiting for " +
      "Mariam Al Suwaidi");
  });
  it("2 to 3 December: the reason names the public holiday", () => {
    const why = d.people.skippedDays("2026-12-02", "2026-12-03");
    expect(why.holidays).toEqual(["UAE National Day"]);
    expect(why.rest).toBe(0);
    expect(d.people.countDays("2026-12-02", "2026-12-03").halves).toBe(0);
    expect(noDaysText(M.record, why)).toBe("That range has no working " +
      "days. Public holiday: UAE National Day.");
  });
  it("a Saturday and Sunday: the reason names the rest days", () => {
    const why = d.people.skippedDays("2026-12-05", "2026-12-06");
    expect(why.holidays).toEqual([]);
    expect(noDaysText(M.record, why)).toBe("That range has no working " +
      "days. Rest days (Saturday and Sunday): 2.");
  });
  it("Arabic has every record word, with the same reason", () => {
    const ar = wordsFor("ar");
    expect(ar.noDaysHoliday("X")).toContain("X");
    expect(ar.sent("Y")).toContain("Y");
    expect(ar.waitingFor("Z")).toContain("Z");
    expect(wordsFor("en")).toBe(M.record);
  });
});
