import { fils } from "@payroll/engine";
import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { stepsFor } from "../../src/asks/model";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Expenses } from "../../src/pay/Expenses";
import { loadPay } from "../../src/pay/load";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** HR's Expense claims list shows the claims people send in the demo
 * (journey J2, LEDGER 24as), beside the seeded ones. */
function Send(p: { children: React.ReactNode }) {
  const { data, state, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "hr", meId: null, seatGrants: [],
      readOnly: false } as never);
    setReady(true);
  }, [dispatch]);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!ready || sent) return;
    const me = "emp-017";
    const amount = 12000n;
    const c = data.signing.chain("expense", me,
      stepsFor(data, state, "expense"), amount);
    dispatch({ type: "ask-new", draft: { templateId: "expense-claim",
      name: "Expense claim", body: "", letterhead: "plain", showsPay: false,
      type: "expense", employeeId: me, choices: {}, addressee: "",
      chain: c.steps, workingDays: c.workingDays, sentOn: data.signing.asOf,
      by: me, role: "employee", claim: { kind: "Taxi and parking",
        date: "2026-10-26", amount: fils(amount),
        note: "Journey test claim" } } } as never);
    setSent(true);
  }, [ready, sent, data, state, dispatch]);
  return sent ? <>{p.children}</> : null;
}

describe("HR's expense claims list", () => {
  afterEach(cleanup);

  it("lists a claim sent in the demo, with where it stands", async () => {
    await loadPay();
    render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
      <ToastProvider><Send><Expenses /></Send></ToastProvider>
    </DemoProvider></LocaleProvider>);
    expect((await screen.findAllByText(/Taxi and parking/)).length)
      .toBeTruthy();
    expect(screen.getByText(/120\.00/)).toBeTruthy();
    expect(screen.getAllByText(/Waiting for/).length).toBeGreaterThan(0);
    // The seeded claims are still there.
    expect(screen.getByText("Aisha Al Marri")).toBeTruthy();
  });
});
