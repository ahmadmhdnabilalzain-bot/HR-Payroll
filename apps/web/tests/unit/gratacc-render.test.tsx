import { cleanup, configure, render, screen, waitFor } from
  "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GratuityReport } from "../../src/gratacc/Report";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";

configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
const SLOW = 30000;
const source = buildDemoSource();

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
          <Suspense fallback={null}><GratuityReport /></Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("Gratuity liability page (Visual v2 frame)", () => {
  it("draws the report inside its kit cards, with the posting panel",
    async () => {
      show();
      await waitFor(() => expect(document.body.textContent)
        .toContain("Gratuity liability by date or range"),
      { timeout: SLOW });
      expect(document.querySelector("[data-variant]")).not.toBeNull();
      expect(document.body.textContent).toContain("Total");
      expect(document.getElementById("ga-post")?.textContent)
        .toBeTruthy();
    }, SLOW);
  it("hide amounts masks the table figures", async () => {
    show("hr", [{ type: "toggle-amounts" }]);
    await waitFor(() => expect(document.body.textContent)
      .toContain("Gratuity liability by date or range"),
      { timeout: SLOW });
    const table = document.querySelector("table");
    expect(table).not.toBeNull();
    expect(table!.textContent).toContain("••••••");
    expect(table!.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  }, SLOW);
  it("IT sees no pay figures", async () => {
    show("it");
    await waitFor(() => expect(document.body.textContent).not.toBe(""),
      { timeout: SLOW });
    expect(document.body.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
  }, SLOW);
});
