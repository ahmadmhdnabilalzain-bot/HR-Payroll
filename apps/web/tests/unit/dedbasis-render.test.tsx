import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi }
  from "vitest";
import { DeductionBasis } from "../../src/dedbasis/Page";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPayFx } from "../../src/payfx/load";
import { ToastProvider } from "../../src/ui/Toast";

// The controller adds the catalog to the i18n indexes; until then the
// namespace is merged in here so the page can be read.
vi.mock("../../src/i18n/en", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/en")>();
  const { dedbasis } = await import("../../src/i18n/en/dedbasis");
  return { ...m, en: { ...m.en, dedbasis } };
});
vi.mock("../../src/i18n/ar", async (orig) => {
  const m = await orig<typeof import("../../src/i18n/ar")>();
  const { dedbasis } = await import("../../src/i18n/ar/dedbasis");
  return { ...m, ar: { ...m.ar, dedbasis } };
});

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => { await loadPayFx(); }, 60000);
const SLOW = 30000;
const source = buildDemoSource();

function Probe() {
  const { state } = useDemo();
  return <p data-testid="audit">{state.auditAdded.map((e) => e.action)
    .join(",")}</p>;
}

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
          <Suspense fallback={null}>
            <DeductionBasis rest={[]} /><Probe />
          </Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("Deduction basis page", () => {
  it("default: every type is current and the loan keeps its sum",
    async () => {
      show();
      await waitFor(() => screen.getByTestId("dedbasis-list"));
      expect(document.body.textContent).toContain("No version saved yet");
      expect(document.body.textContent).toContain("Current: a fixed sum");
      const row = document.querySelector("[data-testid^='ded-row-']")!;
      expect(row.textContent).toContain("Stays as it is");
      expect(screen.getByTestId("ded-list-fine").textContent)
        .toContain("No one has this kind of deduction");
    }, SLOW);
  it("HR picks a basis, sees the change, saves; the audit grows",
    async () => {
      show();
      await waitFor(() => screen.getByTestId("dedbasis-list"));
      fireEvent.change(screen.getByLabelText(
        "Loan instalments: Taken from"), { target: { value: "gross" } });
      fireEvent.change(screen.getByLabelText(
        "Loan instalments: Percentage of it"), { target: { value: "10" } });
      await waitFor(() => expect(document.querySelector(
        "[data-testid^='ded-row-']")!.textContent)
        .toContain("Taken from: gross"));
      fireEvent.click(screen.getByRole("button", { name: "Save policy" }));
      await waitFor(() => expect(document.body.textContent)
        .toContain("Version 1"));
      expect(screen.getByTestId("audit").textContent)
        .toBe("pay.deduction-basis-policy");
      const btn = document.querySelector(
        "[data-testid^='ded-row-'] [data-explain-src]") as HTMLElement;
      expect(btn.getAttribute("data-explain-src"))
        .toMatch(/^dedbasis:.*:LN-2041$/);
      fireEvent.click(btn);
      await waitFor(() => expect(screen.getByRole("dialog").textContent)
        .toContain("Deduction basis"));
    }, SLOW);
  it("hide amounts masks every figure", async () => {
    show("hr", [{ type: "toggle-amounts" }]);
    await waitFor(() => screen.getByTestId("dedbasis-list"));
    const row = document.querySelector("[data-testid^='ded-row-']")!;
    expect(row.textContent).toContain("••••••");
    expect(row.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  }, SLOW);
  it("the General manager reads; IT gets nothing", async () => {
    show("gm");
    await waitFor(() => expect(document.body.textContent)
      .toContain("HR changes the policy"));
    expect(screen.queryByRole("button", { name: "Save policy" })).toBeNull();
    cleanup();
    show("it");
    await waitFor(() => expect(document.body.textContent)
      .toContain("Only HR and the General manager"));
    expect(document.body.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  }, SLOW);
});
