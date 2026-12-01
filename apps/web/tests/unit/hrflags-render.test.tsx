import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { loadAbsenceFx } from "../../src/absence/load";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadPayFx } from "../../src/payfx/load";
import { loadPay } from "../../src/pay/load";
import type { ClockDraft } from "../../src/demo/clock-state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { approvalBlockedBy } from "../../src/demo/derive";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { FlagPanel } from "../../src/hrflags/Panel";
import { PaySettings } from "../../src/hrflags/Settings";
import { HoursBelow } from "../../src/hrflags/Short";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Checks } from "../../src/pay/gate/Checks";
import { PeopleList } from "../../src/people/PeopleList";
import { ToastProvider } from "../../src/ui/Toast";

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => {
  await Promise.all([loadAbsenceFx(), loadTimeSource(), loadExtras(),
    loadRunSource(), loadPayFx(), loadPay()]);
}, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const d0 = source.at({});
const TODAY = d0.people.asOf;
const jose = personFor(d0, "employee");

const draft = (kind: "in" | "out", minute: number): ClockDraft => ({
  employeeId: jose, date: TODAY, kind, minute, madeMs: 1, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  geoRule: null, geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null });
const SHORT_DAY: Action[] = [{ type: "clock-consent", employeeId: jose,
  agreed: true, on: TODAY, noticeVersion: 1 },
{ type: "clock-event", draft: draft("in", 480) },
{ type: "clock-event", draft: draft("out", 840) }];

function Steps(p: { role: Role; actions: Action[];
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    for (const a of p.actions) dispatch(a);
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: React.ReactNode, role: Role = "hr",
  actions: Action[] = []) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={role} actions={actions}>
          <Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the payment account flag", () => {
  it("Checks before pay: a big red flag at the top, with the count",
    async () => {
      show(<Checks />);
      const n = approvalBlockedBy(d0, { role: "hr" } as never).length;
      await waitFor(() => expect(screen.getByTestId("account-stop"))
        .toBeTruthy(), { onTimeout: (e) => new Error(
        `${e.message} BODY: ${document.body.textContent?.slice(0, 300)}`) });
      const box = screen.getByTestId("account-stop");
      expect(box.textContent).toContain(`${n} without a usable payment ` +
        "account");
      // A word, not colour alone: the flag says Stop.
      expect(box.querySelector("[data-flag='red']")?.textContent)
        .toContain("Stop");
      expect(document.body.textContent).toContain("held out of the " +
        "salary file");
    }, SLOW);
  it("People list: the word beside the name, the same people as the " +
    "count", async () => {
    show(<PeopleList />);
    await waitFor(() => expect(document.querySelectorAll(
      "[data-flag='red']").length).toBeGreaterThan(0));
    const flagged = document.querySelectorAll("[data-flag='red']").length;
    expect(flagged).toBe(approvalBlockedBy(d0, { role: "hr" } as never)
      .length);
    expect(document.body.textContent).toMatch(
      /No payment account|Payment account not valid/);
  }, SLOW);
  it("a manager and IT see no flag in the People list", async () => {
    for (const role of ["manager", "it"] as const) {
      show(<PeopleList />, role);
      await waitFor(() => expect(document.body.textContent).toContain(
        "Spreadsheet view"));
      expect(document.querySelectorAll("[data-flag='red']")).toHaveLength(0);
      cleanup();
    }
  }, SLOW);
  it("the panel on the pay run and the GM", async () => {
    show(<FlagPanel kinds={["no-account", "invalid-account"]} />, "gm");
    await waitFor(() => expect(screen.getByTestId("flag-panel"))
      .toBeTruthy());
  }, SLOW);
});

describe("hours below the standard", () => {
  it("the employee sees the card and writes to HR; HR sees the flag",
    async () => {
      show(<HoursBelow />, "employee", SHORT_DAY);
      await waitFor(() => expect(screen.getByTestId("hours-below"))
        .toBeTruthy());
      expect(document.body.textContent).toContain("Hours below the " +
        "standard");
      expect(document.body.textContent).toContain("6h of 8h");
      fireEvent.click(screen.getByText("Write to HR about this day"));
      fireEvent.change(screen.getByRole("textbox"), { target: {
        value: "The bus broke down" } });
      fireEvent.click(screen.getByText("Send to HR"));
      await waitFor(() => expect(document.body.textContent)
        .toContain("Waiting for HR"));
    }, SLOW);
  it("nobody else gets the card", async () => {
    show(<HoursBelow />, "manager", SHORT_DAY);
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.queryByTestId("hours-below")).toBeNull();
  }, SLOW);
  it("the Attendance panel lists the person for HR", async () => {
    show(<FlagPanel kinds={["unjustified", "below-standard"]} />, "hr",
      SHORT_DAY);
    await waitFor(() => expect(screen.getByTestId("flag-panel"))
      .toBeTruthy());
    expect(document.body.textContent).toContain("Below standard hours: " +
      "1 day");
  }, SLOW);
});

describe("pay settings", () => {
  it("the cut-off day and the account policy are saved as a version",
    async () => {
      show(<PaySettings rest={[]} />);
      await waitFor(() => expect(document.body.textContent)
        .toContain("Pay settings"));
      // The three policies are listed with what each does.
      expect(document.body.textContent).toContain("Hold");
      expect(document.body.textContent).toContain("Pay manually");
      expect(document.body.textContent).toContain("Pay next month");
      expect(document.body.textContent).toContain(
        "never typed over");
      expect(document.body.textContent).toContain(
        "Today an entry goes into November's payroll.");
      fireEvent.change(screen.getByRole("combobox"), { target: {
        value: "28" } });
      fireEvent.click(screen.getByText("Save settings"));
      await waitFor(() => expect(document.body.textContent).toContain(
        "Version 1"));
    }, SLOW);
  it("an employee cannot open it", async () => {
    show(<PaySettings rest={[]} />, "employee");
    await waitFor(() => expect(document.body.textContent).toContain(
      "You cannot open this page."));
  }, SLOW);
});
