import { cleanup, configure, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadPayFx } from "../../src/payfx/load";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { NextJournal } from "../../src/payfx/NextJournal";
import { NextRunPanel } from "../../src/payfx/NextRun";
import { PayStep } from "../../src/payrun/PayStep";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
/* Loaded before render, as main.tsx does: no screen waits. */
beforeAll(async () => {
  await Promise.all([loadPayFx(), loadRunSource(), loadExtras()]);
}, 60000);
const SLOW = 30000;

const source = buildDemoSource();
const d0 = source.at({});

/** Signs in as HR and takes the steps before the page mounts. */
function Steps(p: { hide: boolean; hold: boolean;
  children: React.ReactNode }) {
  const { dispatch, data } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const r = data.runPeople();
    const who = data.people.people().find((x) => x.status === "active")!;
    dispatch({ type: "sign-in", role: "hr", meId: null, seatGrants: [],
      readOnly: false } as never);
    dispatch({ type: "pay-request", draft: { kind: "correction",
      employeeId: who.id, amount: fils(123456n), months: null,
      month: "September 2026", effective: null, reason: "Test",
      requestedOn: "2026-10-27", makerId: r.makerId,
      checkerId: r.checkerId } });
    dispatch({ type: "decide", id: "pay-ap-1", verdict: "approve" });
    if (p.hold) {
      const held = data.people.people().find((x) =>
        data.people.payslip(x.id)?.held === null)!;
      dispatch({ type: "salary-hold", hold: { employeeId: held.id,
        reason: "Test", by: r.makerId, role: "hr", on: "2026-10-27" } });
    }
    if (p.hide) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, data, p.hide, p.hold]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: React.ReactNode, hide = false, hold = false) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps hide={hide} hold={hold}>
          <Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the next run on screen", () => {
  it("shows a booked correction, in the panel and the journal", async () => {
    show(<><NextRunPanel /><NextJournal /></>);
    await waitFor(() => expect(screen.getByTestId("next-run")
      .textContent).toContain("Pay correction"));
    expect(screen.getByTestId("next-run").textContent)
      .toContain("1,234.56");
    expect(screen.getByTestId("next-journal").textContent)
      .toContain("balance, exactly");
  }, SLOW);

  it("masks every figure when amounts are hidden", async () => {
    show(<><NextRunPanel /><NextJournal /></>, true);
    await waitFor(() => expect(screen.getByTestId("next-run")
      .textContent).toContain("Pay correction"));
    expect(screen.getByTestId("next-run").textContent).toContain("•");
    const text = screen.getByTestId("next-run").textContent +
      screen.getByTestId("next-journal").textContent;
    expect(text).not.toMatch(/\d,\d{3}\.\d{2}|\d+\.\d{2}/);
  }, SLOW);

  it("the Pay step's file follows a salary hold", async () => {
    const was = d0.headline().sifPeople;
    show(<PayStep />, false, true);
    await waitFor(() => expect(document.body.textContent)
      .toContain(`${was - 1} `));
  }, SLOW);
});
