import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { loadPay } from "../../src/pay/load";
import { loadReportsSource } from "../../src/reports/load";
import CompanyStatus from "../../src/shell/CompanyStatus";

/**
 * The chairman's read-only board carries the Hide amounts switch, so
 * "one switch hides pay" holds for his seat too: the one money figure on
 * the board (Hiring budget left) goes to the mask and back.
 */
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
beforeAll(async () => {
  await Promise.all([loadPay(), loadTimeSource(), loadReportsSource()]);
}, 60000);

function Chairman(p: { children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "gm", meId: null, seatGrants: [],
      readOnly: true } as never);
    setReady(true);
  }, [dispatch]);
  return ready ? <>{p.children}</> : null;
}

describe("the chairman's board and Hide amounts", () => {
  it("the switch is on the board and masks the budget figure", async () => {
    render(
      <LocaleProvider>
        <DemoProvider source={buildDemoSource()}>
          <Chairman>
            <Suspense fallback={null}><CompanyStatus /></Suspense>
          </Chairman>
        </DemoProvider>
      </LocaleProvider>);
    await screen.findByRole("heading", { name: "Company status" },
      { timeout: 20000 });
    const tile = (await screen.findByText("Hiring budget left", {},
      { timeout: 30000 })).closest("li")!;
    expect(tile.textContent).toMatch(/\d{1,3}(,\d{3})+/);
    fireEvent.click(screen.getByRole("button", { name: "Hide amounts" }));
    expect(tile.textContent).not.toMatch(/\d{1,3}(,\d{3})+/);
    expect(tile.textContent).toContain("••••••");
    fireEvent.click(screen.getByRole("button", { name: "Show amounts" }));
    expect(tile.textContent).toMatch(/\d{1,3}(,\d{3})+/);
  }, 60000);
});
