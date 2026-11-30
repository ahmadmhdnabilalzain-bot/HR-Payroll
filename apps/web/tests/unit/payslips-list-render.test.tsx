import { cleanup, configure, fireEvent, render, screen, within }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState, type ReactNode }
  from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPay } from "../../src/pay/load";
import { PayArea } from "../../src/pay/PayArea";
import { Payslip } from "../../src/people/Payslip";
import { findMoney } from "../../src/ui/moneyScan";
import { ToastProvider } from "../../src/ui/Toast";

/**
 * The payslips list, rendered: the signed-off run and the months before
 * it list every person, each row opens that person's payslip, and the
 * payslip shows every line. IT is turned away; Hide amounts masks.
 */
configure({ asyncUtilTimeout: 8000 });
vi.setConfig({ testTimeout: 30_000 });
const source = buildDemoSource();

function Scene(p: { role: Role; hide?: boolean; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: p.role, meId: null, grants: [] });
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.hide]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: ReactNode, role: Role, hide = false) => render(
  <LocaleProvider><DemoProvider source={source}><ToastProvider>
    <Scene role={role} hide={hide}>
      <Suspense fallback={null}>{ui}</Suspense></Scene>
  </ToastProvider></DemoProvider></LocaleProvider>);

beforeEach(() => { sessionStorage.clear(); location.hash = ""; });
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadRunSource(), loadPay()]);
}, 60_000);

async function slipRows(key: string, role: Role = "hr") {
  const r = show(<PayArea rest={["runs", key]} />, role);
  fireEvent.click(await screen.findByRole("tab", { name: /^Payslips/ }));
  const list = await screen.findByRole("list", { name: "Payslips" });
  return { ...r, list, rows: within(list).getAllByRole("listitem") };
}

describe("the run's payslips", () => {
  for (const role of ["hr", "gm"] as const) {
    it(`${role}: October lists 31, each row opens the payslip`, async () => {
      const { rows } = await slipRows("2026-10", role);
      expect(rows).toHaveLength(31);
      const hrefs = rows.map((x) => x.getAttribute("data-href"));
      expect(hrefs.every((h) => /^#\/people\/emp-\d{3}\/payslip$/
        .test(h ?? ""))).toBe(true);
      expect(new Set(hrefs).size).toBe(31);
    });
  }

  it("October marks the held person and the leaver", async () => {
    const { rows } = await slipRows("2026-10");
    const held = rows.filter((x) => within(x).queryByText("Held"));
    expect(held.map((x) => x.getAttribute("data-href")))
      .toEqual(["#/people/emp-023/payslip"]);
    const left = rows.filter((x) => within(x).queryByText("Left"));
    expect(left.map((x) => x.getAttribute("data-href")))
      .toEqual(["#/people/emp-014/payslip"]);
  });

  it.each(["2026-06", "2026-07", "2026-08", "2026-09"])(
    "%s lists 30, each row opens that month's payslip", async (key) => {
      const { rows } = await slipRows(key);
      expect(rows).toHaveLength(30);
      expect(rows.every((x) => new RegExp(
        `^#/people/emp-\\d{3}/payslip/${key}$`)
        .test(x.getAttribute("data-href") ?? ""))).toBe(true);
    });

  it("the leaver is marked in the month they left, not before",
    async () => {
      const { rows } = await slipRows("2026-09");
      expect(rows.filter((x) => within(x).queryByText("Left")))
        .toHaveLength(0);
    });

  it("IT is turned away", async () => {
    const r = show(<PayArea rest={["runs", "2026-10"]} />, "it");
    expect((await screen.findByRole("heading", { level: 1 })).textContent)
      .toMatch(/This page is/);
    expect(findMoney(r.container.textContent ?? "")).toEqual([]);
  });

  it("Hide amounts masks every figure in the list", async () => {
    const r = show(<PayArea rest={["runs", "2026-10"]} />, "hr", true);
    fireEvent.click(await screen.findByRole("tab", { name: /^Payslips/ }));
    await screen.findByRole("list", { name: "Payslips" });
    expect(findMoney(r.container.textContent ?? "")).toEqual([]);
  });
});

describe("a month's payslip page", () => {
  it.each([["2026-06"], ["2026-09"]])("%s shows its lines", async (m) => {
    const r = show(<Payslip id="emp-001" month={m} />, "hr");
    await screen.findByText("Earnings");
    const text = r.container.textContent ?? "";
    expect(text).toContain("Basic");
    expect(text).toContain("Net pay");
    expect(screen.getByText("Deductions")).toBeTruthy();
    expect(findMoney(text).length).toBeGreaterThan(3);
  });

  it("a month with no payslip says so, never blank", async () => {
    show(<Payslip id="emp-001" month="2026-12" />, "hr");
    expect(await screen.findByText("No payslip for December 2026."))
      .toBeTruthy();
  });

  it("IT sees no pay on a past payslip", async () => {
    const r = show(<Payslip id="emp-001" month="2026-09" />, "it");
    await screen.findByRole("heading", { level: 1 });
    expect(findMoney(r.container.textContent ?? "")).toEqual([]);
  });

  it("Hide amounts masks a past payslip", async () => {
    const r = show(<Payslip id="emp-001" month="2026-09" />, "hr", true);
    await screen.findByText("Earnings");
    expect(findMoney(r.container.textContent ?? "")).toEqual([]);
  });
});
