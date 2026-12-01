import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { AttendancePay } from "../../src/attpay/Page";
import type { ClockDraft } from "../../src/demo/clock-state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { NextRunPanel } from "../../src/payfx/NextRun";
import { loadPayFx } from "../../src/payfx/load";
import { BackFromLeave } from "../../src/resume/Page";
import { ToastProvider } from "../../src/ui/Toast";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => {
  await Promise.all([loadTimeSource(), loadPayFx()]);
}, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const d0 = source.at({});
const TODAY = d0.people.asOf;
const jose = personFor(d0, "employee");

const draft = (kind: "in" | "out", minute: number): ClockDraft => ({
  employeeId: jose, date: TODAY, kind, minute, madeMs: 1, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null });
const SHORT_DAY: Action[] = [{ type: "clock-consent", employeeId: jose,
  agreed: true, on: TODAY, noticeVersion: 1 },
{ type: "clock-event", draft: draft("in", 480) },
{ type: "clock-event", draft: draft("out", 900) }];
const DEDUCT: Action = { type: "attpay-policy", by: "x", on: TODAY,
  shortDay: "deduct-minutes", graceMinutes: 0, extraHours: "flag" };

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

const page = <AttendancePay rest={[]} />;

describe("Attendance in pay", () => {
  it("default: both flags only, a short day has no pay effect",
    async () => {
      show(page, "hr", SHORT_DAY);
      await waitFor(() => expect(screen.getByTestId("attpay-list"))
        .toBeTruthy());
      expect(document.body.textContent).toContain("No version saved yet");
      const row = screen.getByTestId(`attpay-row-${jose}`);
      expect(row.textContent).toContain("Flag only: no pay effect");
      expect(screen.getAllByRole("radio", { name: /Flag only/ })
        .every((r) => (r as HTMLInputElement).checked)).toBe(true);
    }, SLOW);
  it("HR saves the deduction policy; the row moves; the figure explains",
    async () => {
      show(page, "hr", SHORT_DAY);
      await waitFor(() => screen.getByTestId(`attpay-row-${jose}`));
      fireEvent.click(screen.getByLabelText(/Deduct the minutes short/));
      fireEvent.click(screen.getByRole("button", { name: "Save policy" }));
      await waitFor(() => expect(document.body.textContent)
        .toContain("Version 1"));
      const row = screen.getByTestId(`attpay-row-${jose}`);
      expect(row.textContent).not.toContain("Flag only");
      const btn = row.querySelector("[data-explain-src]") as HTMLElement;
      expect(btn.getAttribute("data-explain-src")).toBe(`attpay:${jose}`);
      fireEvent.click(btn);
      await waitFor(() => expect(screen.getByRole("dialog").textContent)
        .toContain("Attendance in pay"));
    }, SLOW);
  it("the General manager reads; IT gets nothing", async () => {
    show(page, "gm");
    await waitFor(() => expect(document.body.textContent)
      .toContain("HR changes the policy"));
    expect(screen.queryByRole("button", { name: "Save policy" })).toBeNull();
    cleanup();
    show(page, "it");
    await waitFor(() => expect(document.body.textContent)
      .toContain("Only HR and the General manager"));
  }, SLOW);
  it("the pay run's next-run panel says nothing by default", async () => {
    show(<NextRunPanel />, "hr", SHORT_DAY);
    await waitFor(() => screen.getByTestId("next-run"));
    expect(screen.queryByTestId("attpay-run-note")).toBeNull();
    expect(screen.queryByTestId("this-run")).toBeNull();
    cleanup();
    const withDeduct: Action[] = list(...SHORT_DAY, DEDUCT);
    show(<NextRunPanel />, "hr", withDeduct);
    await waitFor(() => screen.getByTestId("attpay-run-note"));
  }, SLOW);
});

describe("Back from long leave", () => {
  const resume = <BackFromLeave rest={[]} />;
  it("default: no one listed", async () => {
    show(resume);
    await waitFor(() => expect(document.body.textContent)
      .toContain("People on long leave, and those back"));
  }, SLOW);
  it("HR lowers the setting, records a return, takes it back",
    async () => {
      show(resume, "hr", [{ type: "resume-policy", minDays: 3, by: "x",
        on: TODAY }]);
      await waitFor(() => screen.getByTestId("resume-list"));
      const row = document.querySelector("[data-status='seen']")!;
      expect(row.textContent).toContain("record the return");
      fireEvent.click(row.querySelector("button[type='submit']")!);
      await waitFor(() => expect(document.querySelector(
        "[data-status='back']")).toBeTruthy());
      fireEvent.click(screen.getByRole("button", { name: "Take back" }));
      await waitFor(() => expect(document.querySelector(
        "[data-status='back']")).toBeNull());
    }, SLOW);
});
