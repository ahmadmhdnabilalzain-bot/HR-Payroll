import { cleanup, fireEvent, render, screen, waitFor, within } from
  "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { EinvxView } from "../../src/einvx/EinvxView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";

/**
 * The exchange's screen: refused by URL for employee, manager and IT,
 * behind the finance switch, and HR or the General manager can send.
 */
afterEach(cleanup);
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});

const OPEN = "This page is open to HR and the General manager only.";

function Screen(p: { role: Role; on: boolean; rest: string[] }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: p.role, meId: null, seatGrants: [],
      readOnly: false } as never);
    if (p.on) {
      dispatch({ type: "fin-switch", feature: "einvx", on: true,
        by: "emp-001", role: "hr", at: "2026-12-01" });
    }
    setReady(true);
  }, [dispatch, p.role, p.on]);
  return ready ? <EinvxView rest={p.rest} /> : null;
}

function mount(role: Role, on: boolean, rest: string[] = ["outbox"]) {
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <Suspense fallback={null}>
          <Screen role={role} on={on} rest={rest} />
        </Suspense>
      </DemoProvider>
    </LocaleProvider>);
}

describe("the exchange screen by URL", () => {
  for (const role of ["employee", "manager", "it"] as const) {
    it(`refuses ${role}: the open-to-HR page, no invoice list`, async () => {
      mount(role, true);
      expect(await screen.findByText(OPEN, {}, { timeout: 20000 }))
        .toBeTruthy();
      expect(screen.queryByRole("list", { name: "Outgoing invoices" }))
        .toBeNull();
    }, 30000);
  }

  it("with the switch off, HR gets the not-on page, not the list",
    async () => {
      mount("hr", false);
      await screen.findByRole("heading", { level: 1 }, { timeout: 20000 });
      expect(screen.queryByRole("list", { name: "Outgoing invoices" }))
        .toBeNull();
    }, 30000);

  it("with the switch on, HR sees the list under the Demo connector",
    async () => {
      mount("hr", true);
      const list = await screen.findByRole("list", { name: "Outgoing " +
        "invoices" }, { timeout: 20000 });
      expect(screen.getByText(/Demo connector/)).toBeTruthy();
      expect(within(list).getAllByRole("button", { name: "Send" }))
        .toHaveLength(3);
    }, 30000);

  it("sending an even invoice shows it as sent",
    async () => {
      mount("hr", true);
      const list = await screen.findByRole("list", { name: "Outgoing " +
        "invoices" }, { timeout: 20000 });
      const row = list.querySelector("[data-invoice='INV-0002']") as
        HTMLElement;
      fireEvent.click(within(row).getByRole("button", { name: "Send" }));
      await waitFor(() => {
        const now = document.querySelector("[data-invoice='INV-0002']");
        expect(now?.textContent ?? "").toContain("Sent, waiting for a reply");
      }, { timeout: 20000 });
    }, 30000);
});
