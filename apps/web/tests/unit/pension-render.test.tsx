import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { GccRecords } from "../../src/pension/GccRecords";
import { MONEY_MASK } from "../../src/ui/mask";
import { PaySettings } from "../../src/hrflags/Settings";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Payslip } from "../../src/people/Payslip";
import { ToastProvider } from "../../src/ui/Toast";

/**
 * The pension screens (LEDGER 24cx): with both settings off the payslip
 * keeps "Not computed"; with Compute pension on, a Sharjah site and a
 * recorded cohort, it shows the lines "as we read it".
 */
configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
const SLOW = 30000;
const source = buildDemoSource();
const ON = source.at({}).people.asOf;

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

const show = (ui: React.ReactNode, actions: Action[] = []) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role="hr" actions={actions}>
          <Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

const TURN_ON: Action[] = [
  { type: "pension", op: "setting", by: "emp-002", on: ON,
    computePension: true, difcEmployer: false },
  { type: "pension", op: "cohort", personId: "emp-006",
    cohort: "dl57-2023", by: "emp-002", on: ON },
  { type: "emirati", op: "emirate", site: "br-al-ain", code: "SH" }];

describe("pension on the payslip", () => {
  it("off: Not computed, no pension lines", async () => {
    show(<Payslip id="emp-006" />);
    await waitFor(() => expect(document.body.textContent)
      .toContain("Not computed"));
    expect(document.querySelector("[data-pension-slip]")).toBeNull();
  }, SLOW);

  it("on: the shares as we read it, each with its working", async () => {
    show(<Payslip id="emp-006" />, TURN_ON);
    await waitFor(() => expect(document.querySelector(
      "[data-pension-slip]")).not.toBeNull());
    const text = document.body.textContent ?? "";
    expect(text).toContain("Pension (employee share)");
    expect(text).toContain("Employer pension contribution");
    expect(text).toContain("Government support");
    expect(text).toContain("Net pay with pension");
    expect(text).toContain("1,650.00");
    expect(document.querySelectorAll("[data-pension-line]"))
      .toHaveLength(4);
  }, SLOW);
});

describe("pension settings", () => {
  it("are off by default and saved as a version", async () => {
    show(<PaySettings rest={[]} />);
    await waitFor(() => expect(document.body.textContent)
      .toContain("Compute pension"));
    const box = screen.getByRole("checkbox", { name: /Compute pension/ });
    expect((box as HTMLInputElement).checked).toBe(false);
    expect(document.body.textContent).toContain("stays Not computed");
    fireEvent.click(box);
    fireEvent.click(screen.getByText("Save pension settings"));
    await waitFor(() => expect(document.body.textContent)
      .toContain("Version 1, saved on"));
  }, SLOW);
});

describe("the GCC worked example with Hide amounts on", () => {
  it("keeps the wage input masked and read only", async () => {
    show(<GccRecords />, [{ type: "toggle-amounts" }]);
    const box = await screen.findByLabelText("Worked example: monthly wage"
      + " (AED)");
    expect((box as HTMLInputElement).value).toBe(MONEY_MASK);
    expect((box as HTMLInputElement).readOnly).toBe(true);
  }, SLOW);
});
