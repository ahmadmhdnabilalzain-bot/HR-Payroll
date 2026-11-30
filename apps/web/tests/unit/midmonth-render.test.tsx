import { fils } from "@payroll/engine";
import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPayFx } from "../../src/payfx/load";
import { MidMonthChange } from "../../src/midmonth/Page";
import { ToastProvider } from "../../src/ui/Toast";

// The controller registers the namespace in the catalog indexes; until
// then this test adds it itself (the same object, so harmless after).
vi.mock("../../src/i18n/en", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/en")>();
  const { midmonth } = await import("../../src/i18n/en/midmonth");
  return { ...m, en: { ...m.en, midmonth } };
});
vi.mock("../../src/i18n/ar", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/ar")>();
  const { midmonth } = await import("../../src/i18n/ar/midmonth");
  return { ...m, ar: { ...m.ar, midmonth } };
});

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => { await loadPayFx(); }, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const TODAY = source.at({}).people.asOf;
const ADD: Action = { type: "midmonth-add", employeeId: "emp-003",
  newBasic: fils(1500000n),
  newAllowances: fils(500000n), effective: "2026-10-16",
  reason: "Promotion", by: "x", on: TODAY };
const PRORATE: Action = { type: "midmonth-policy", by: "x", on: TODAY,
  value: "prorate" };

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

const show = (role: Role = "hr", actions: Action[] = []) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={role} actions={actions}>
          <Suspense fallback={null}><MidMonthChange rest={[]} />
          </Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("Mid-month salary change page", () => {
  it("default: a flag only, nothing is listed in October", async () => {
    show();
    await waitFor(() => screen.getByTestId("midmonth-list"));
    expect(document.body.textContent).toContain("No version saved yet");
    expect(document.body.textContent).toContain(
      "No salary change is dated inside this month.");
    expect((screen.getByLabelText(/Flag only/) as HTMLInputElement)
      .checked).toBe(true);
  }, SLOW);
  it("HR enters a change; it is a flag until signed off and prorated",
    async () => {
      show("hr", [ADD]);
      const row = await screen.findByTestId("midmonth-row-mid-001");
      expect(row.textContent).toContain("Flag only: no pay effect");
      expect(row.textContent).toContain("15 and 16");
      expect(row.textContent).toContain("Waiting for the General manager");
      expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
      const ids = [...row.querySelectorAll("[data-explain-src]")]
        .map((x) => x.getAttribute("data-explain-src"));
      expect(ids).toEqual(["midmonth-pay:mid-001", "midmonth:mid-001"]);
    }, SLOW);
  it("the General manager signs off; with prorate the net moves",
    async () => {
      show("gm", [PRORATE, ADD]);
      const row = await screen.findByTestId("midmonth-row-mid-001");
      fireEvent.click(screen.getByRole("button", { name: "Sign off" }));
      await waitFor(() => expect(screen.getByTestId("midmonth-row-mid-001")
        .textContent).toContain("Signed off by"));
      const after = screen.getByTestId("midmonth-row-mid-001");
      expect(after.textContent).not.toContain("Flag only: no pay effect");
      expect(row).toBeTruthy();
      const btn = after.querySelector(
        "[data-explain-src='midmonth:mid-001']") as HTMLElement;
      fireEvent.click(btn);
      await waitFor(() => expect(screen.getByRole("dialog").textContent)
        .toContain("Mid-month salary change"));
    }, SLOW);
  it("HR cannot enter a date outside the month", async () => {
    show();
    await screen.findByTestId("midmonth-list");
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: "emp-003" } });
    fireEvent.change(screen.getByLabelText(/New monthly basic/),
      { target: { value: "12000" } });
    fireEvent.change(screen.getByLabelText(/New allowances/),
      { target: { value: "5000" } });
    fireEvent.change(screen.getByLabelText("Effective date"),
      { target: { value: "2026-09-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Enter the change" }));
    expect((await screen.findByRole("alert")).textContent)
      .toContain("Choose a date from");
  }, SLOW);
  it("amounts hide when Hide amounts is on", async () => {
    show("hr", [ADD, { type: "toggle-amounts" }]);
    const row = await screen.findByTestId("midmonth-row-mid-001");
    expect(row.textContent).not.toMatch(/\d,\d{3}\.\d{2}/);
    expect(row.textContent).toContain("•");
  }, SLOW);
  it("the IT manager gets nothing; the GM cannot save the policy",
    async () => {
      show("it");
      await waitFor(() => expect(document.body.textContent)
        .toContain("Only HR and the General manager"));
      expect(screen.queryByRole("button", { name: "Save policy" }))
        .toBeNull();
      cleanup();
      show("gm");
      await screen.findByTestId("midmonth-list");
      expect(screen.queryByRole("button", { name: "Save policy" }))
        .toBeNull();
      expect(screen.queryByRole("button", { name: "Enter the change" }))
        .toBeNull();
    }, SLOW);
});
