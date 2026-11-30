import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadPayFx } from "../../src/payfx/load";
import { SplitRunNote } from "../../src/selpay/RunNote";
import { SelectivePayments } from "../../src/selpay/Page";
import { SplitSlipNote } from "../../src/selpay/SlipNote";
import { ToastProvider } from "../../src/ui/Toast";

// The catalogue index is the controller's to edit: add this
// namespace for the render only.
vi.mock("../../src/i18n/en", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/en")>();
  const { selpay } = await import("../../src/i18n/en/selpay");
  return { ...m, en: { ...m.en, selpay } };
});
vi.mock("../../src/i18n/ar", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/ar")>();
  const { selpay } = await import("../../src/i18n/ar/selpay");
  return { ...m, ar: { ...m.ar, selpay } };
});

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => {
  await Promise.all([loadPayFx(), loadRunSource()]);
}, 60000);
const SLOW = 30000;
const source = buildDemoSource();
const d0 = source.at({});
const TODAY = d0.people.asOf;
const ID = d0.people.people().map((p) => p.id).find((id) =>
  d0.people.payslip(id)?.held === null)!;
const NET = d0.people.payslip(ID)!.netFils;
const SPLIT: Action = { type: "selpay-split", split: { employeeId: ID,
  net: NET, nowFils: NET / 2n as typeof NET, basisPoints: null,
  reason: "Advance repaid", by: personFor(d0, "hr"), role: "hr", on: TODAY } };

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

const page = <SelectivePayments rest={[]} />;

describe("Selective payments page", () => {
  it("default: nothing is split, the form is there", async () => {
    show(page);
    await waitFor(() => screen.getByTestId("selpay-list"));
    expect(document.body.textContent).toContain("No pay is split");
    expect(document.body.textContent).toContain("No version saved yet");
    expect(screen.queryByTestId("selpay-run-note")).toBeNull();
  }, SLOW);

  it("HR sets a split from the form, sees it, releases it", async () => {
    show(page);
    await waitFor(() => screen.getByLabelText("Person"));
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: ID } });
    fireEvent.change(await screen.findByLabelText("Pay now, in AED"),
      { target: { value: "1" } });
    await waitFor(() => screen.getByTestId("selpay-preview"));
    fireEvent.click(screen.getByRole("button", { name: "Set the split" }));
    const row = await screen.findByTestId(`selpay-row-${ID}`);
    expect(row.getAttribute("data-status")).toBe("active");
    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    await waitFor(() => expect(screen.getByTestId(`selpay-row-${ID}`)
      .getAttribute("data-status")).toBe("released"));
    expect(screen.getByTestId("selpay-carried").textContent)
      .not.toContain("Nothing is carried");
  }, SLOW);

  it("a bad amount says why and the button waits", async () => {
    show(page);
    await waitFor(() => screen.getByLabelText("Person"));
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: ID } });
    fireEvent.change(await screen.findByLabelText("Pay now, in AED"),
      { target: { value: "99999999" } });
    await waitFor(() => screen.getByRole("alert"));
    expect((screen.getByRole("button", { name: "Set the split" }) as
      HTMLButtonElement).disabled).toBe(true);
  }, SLOW);

  it("the figure opens its explanation", async () => {
    show(page, "hr", [SPLIT]);
    const row = await screen.findByTestId(`selpay-row-${ID}`);
    const btn = row.querySelector("[data-explain-src]") as HTMLElement;
    expect(btn.getAttribute("data-explain-src")).toBe(`selpay:${ID}`);
    fireEvent.click(btn);
    await waitFor(() => expect(screen.getByRole("dialog").textContent)
      .toContain("Held for later"));
  }, SLOW);

  it("two sign-off: a waiting split, the General manager signs",
    async () => {
      show(page, "gm", [{ type: "selpay-policy", by: "x", on: TODAY,
        signOff: "two" }, SPLIT]);
      const row = await screen.findByTestId(`selpay-row-${ID}`);
      expect(row.getAttribute("data-status")).toBe("waiting");
      fireEvent.click(screen.getByRole("button", { name: "Sign off" }));
      await waitFor(() => expect(screen.getByTestId(`selpay-row-${ID}`)
        .getAttribute("data-status")).toBe("active"));
    }, SLOW);

  it("the General manager reads; IT is turned away", async () => {
    show(page, "gm", [SPLIT]);
    await waitFor(() => screen.getByTestId("selpay-list"));
    expect(screen.queryByRole("button", { name: "Release" })).toBeNull();
    cleanup();
    show(page, "it", [SPLIT]);
    await waitFor(() => expect(document.body.textContent)
      .toContain("for HR and the General manager"));
    expect(screen.queryByTestId("selpay-list")).toBeNull();
  }, SLOW);

  it("Hide amounts masks the figures", async () => {
    show(page, "hr", [SPLIT, { type: "toggle-amounts" }]);
    const row = await screen.findByTestId(`selpay-row-${ID}`);
    expect(row.textContent).toContain("•");
    expect(row.textContent).not.toMatch(/\d,\d{3}\.\d{2}/);
  }, SLOW);

  it("the payslip and run notes show only with a split", async () => {
    show(<><SplitSlipNote employeeId={ID} /><SplitRunNote /></>);
    await waitFor(() => expect(document.body.textContent).toBe(""));
    cleanup();
    show(<><SplitSlipNote employeeId={ID} /><SplitRunNote /></>, "hr",
      [SPLIT]);
    await waitFor(() => screen.getByTestId("selpay-slip"));
    expect(screen.getByTestId("selpay-slip").textContent)
      .toContain("Paid now / Held for later");
    expect(screen.getByTestId("selpay-run-note")).toBeTruthy();
  }, SLOW);
});
