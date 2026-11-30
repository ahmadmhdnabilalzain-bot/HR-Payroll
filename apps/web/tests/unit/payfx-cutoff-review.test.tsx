import { cleanup, configure, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadPayFx } from "../../src/payfx/load";
import { loadAbsenceFx } from "../../src/absence/load";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { loadPay } from "../../src/pay/load";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ReviewStep } from "../../src/payrun/ReviewStep";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

/**
 * The cut-off day reaches the real pay run (24bk residual closed): the
 * pay run's Review page (`payrun/ReviewStep.tsx`, which mounts the
 * pay-effects panel through `useNextRun`) puts a correction made on the
 * 27th into the October run when the cut-off day is 28, and into the
 * November run with no cut-off day (the default, unchanged).
 */
useFreshStory();
configure({ asyncUtilTimeout: 20000 });
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadPayFx(), loadRunSource(), loadExtras(),
    loadTimeSource(), loadAbsenceFx(), loadPay()]);
}, 60000);
const SLOW = 45000;
const source = buildDemoSource();

function Steps(p: { cutoff: number | null; children: React.ReactNode }) {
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
    if (p.cutoff !== null) {
      dispatch({ type: "hrf-paypolicy", by: r.makerId,
        on: data.people.asOf, noAccountPolicy: "hold",
        cutoffDay: p.cutoff });
    }
    dispatch({ type: "pay-request", draft: { kind: "correction",
      employeeId: who.id, amount: fils(123456n), months: null,
      month: "September 2026", effective: null, reason: "Test",
      requestedOn: data.people.asOf, makerId: r.makerId,
      checkerId: r.checkerId } });
    dispatch({ type: "decide", id: "pay-ap-1", verdict: "approve" });
    setReady(true);
  }, [dispatch, data, p.cutoff]);
  return ready ? <>{p.children}</> : null;
}

const show = (cutoff: number | null) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps cutoff={cutoff}>
          <Suspense fallback={null}><ReviewStep /></Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the pay run's Review follows the cut-off day", () => {
  it("no cut-off day: the correction waits for November", async () => {
    show(null);
    await waitFor(() => expect(screen.getByTestId("next-run")
      .textContent).toContain("Pay correction"), { onTimeout: (e) =>
      new Error(`${e.message} BODY: ${document.body.textContent
        ?.slice(0, 400)}`) });
    expect(screen.queryByTestId("this-run")).toBeNull();
  }, SLOW);
  it("cut-off day 28: made on the 27th, it joins October", async () => {
    show(28);
    await waitFor(() => expect(screen.getByTestId("this-run")
      .textContent).toContain("Pay correction"));
    expect(screen.getByTestId("this-run").textContent)
      .toContain("October 2026");
    expect(screen.getByTestId("next-run").textContent)
      .not.toContain("Pay correction");
  }, SLOW);
  it("cut-off day 20: made after it, it waits for November", async () => {
    show(20);
    await waitFor(() => expect(screen.getByTestId("next-run")
      .textContent).toContain("Pay correction"));
    expect(screen.queryByTestId("this-run")).toBeNull();
  }, SLOW);
});
