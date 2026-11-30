import { act, cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { addDays, mondayOf, weekDates } from "../../src/tempstaff/dates";
import { TempView } from "../../src/tempstaff/TempView";
import type { TempAction } from "../../src/tempstaff/state";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The pages, rendered. The longer walk is e2e/tempstaff.spec.ts.
 */
afterEach(cleanup);

const d = source.at({});
const TODAY = d.people.asOf;
const HR = d.people.personas().hrId;
const WEEK = addDays(mondayOf(TODAY), -7);
const DAYS = weekDates(WEEK);
const st = { on: TODAY, by: HR };

const story: TempAction[] = [
  { type: "tmp-agency-add", name: "Zarqan Demo Staffing",
    licenceNo: "LIC-DEMO-1", checkedOn: TODAY, checkedBy: "HR",
    reviewOn: addDays(TODAY, 300), ...st },
  { type: "tmp-worker-add", name: "Demo Temp One", agencyId: "ag-1",
    trade: "Painter", rateFils: 1250, ...st },
  { type: "tmp-place", workerId: "wk-1", date: DAYS[0] ?? WEEK,
    siteId: d.shifts.branches[0]?.id ?? "hq", ...st },
  { type: "tmp-sheet-enter", workerId: "wk-1", weekStart: WEEK,
    days: [{ date: DAYS[0] ?? WEEK, start: "08:00", end: "16:00",
      breakMin: 0 }], ...st },
  { type: "tmp-sheet-sign", id: "ts-1", ...st },
  { type: "tmp-invoice-total", agencyId: "ag-1", from: WEEK, to: WEEK,
    totalFils: 10500, invoiceRef: "INV-1", ...st },
];

function Seed(p: { children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    for (const a of story) dispatch(a as unknown as Action);
    setOk(true);
  }, [dispatch]);
  return ok ? <>{p.children}</> : null;
}

function page(role: Role, rest: string[], o: { hide?: boolean;
  seed?: boolean } = {}) {
  const view = <TempView rest={rest} />;
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          {o.seed === false ? (
            <As role={role} hide={o.hide === true}>{view}</As>
          ) : (
            <Seed><As role={role} hide={o.hide === true}>{view}</As></Seed>
          )}
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

describe("agencies", () => {
  it("HR registers an agency with no check; it cannot be scheduled",
    async () => {
      page("hr", [], { seed: false });
      expect(await screen.findByTestId("temp-rule")).toBeTruthy();
      expect(screen.getByTestId("temp-no-agency")).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Agency name"),
        { target: { value: "Zarqan Demo Staffing" } });
      fireEvent.change(screen.getByLabelText(
        "Licence number (as you wrote it)"), { target: { value: "L-9" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Register an agency" }));
      const card = await screen.findByTestId("agency-AGY-0001");
      expect(card.textContent).toContain("No check recorded");
      expect(card.textContent).toContain("Not recorded");
    });
  it("the tabs follow the seat: IT has no timesheets or invoices",
    async () => {
      page("it", [], { seed: false });
      await screen.findByTestId("temp-rule");
      const tabs = screen.getAllByRole("link").map((a) => a.textContent);
      expect(tabs).toContain("Agencies");
      expect(tabs).toContain("Schedule");
      expect(tabs).not.toContain("Timesheets");
      expect(tabs).not.toContain("Invoice check");
      expect(tabs).not.toContain("Temps");
      expect(screen.queryByRole("button", { name: "Register an agency" }))
        .toBeNull();
    });
});

describe("seats", () => {
  it("IT cannot open the timesheets or the invoice check", async () => {
    page("it", ["sheets"]);
    expect(await screen.findByTestId("temp-outside")).toBeTruthy();
    expect(screen.queryByTestId("temp-sheets")).toBeNull();
    cleanup();
    page("it", ["invoices"]);
    expect((await screen.findByTestId("temp-outside")).textContent)
      .toContain("not for this seat");
    expect(screen.queryByTestId("temp-invoice")).toBeNull();
  });
  it("IT sees how many temps, never who", async () => {
    page("it", ["schedule"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Previous week" }));
    const dayBox = await screen.findByTestId(`day-${DAYS[0]}`);
    expect(dayBox.textContent).toContain("Temps: 1");
    expect(dayBox.textContent).not.toContain("Demo Temp One");
  });
  it("an employee is shut out", async () => {
    page("employee", []);
    expect((await screen.findByTestId("temp-outside")).textContent)
      .toContain("not for this seat");
  });
  it("a manager sees no rate on the temps page", async () => {
    page("manager", ["workers"]);
    expect((await screen.findByTestId("temp-outside")).textContent)
      .toContain("not for this seat");
  });
});

describe("the invoice check", () => {
  it("shows hours, expected, total and difference to HR", async () => {
    page("hr", ["invoices"]);
    const box = await screen.findByTestId("temp-invoice");
    expect(screen.getByTestId("inv-hours").textContent).toContain("8:00");
    expect(box.textContent).toContain("AED");
    expect(screen.getByTestId("inv-expected").textContent)
      .toContain("100.00");
    expect(screen.getByTestId("inv-diff").textContent).toContain("5.00");
  });
  it("Hide amounts masks every money value", async () => {
    page("hr", ["invoices"], { hide: true });
    const box = await screen.findByTestId("temp-invoice");
    expect(box.textContent).not.toContain("100.00");
    expect(box.textContent).not.toContain("105.00");
    expect(box.textContent).not.toContain("5.00");
    expect(box.textContent).toContain("••••••");
  });
  it("hand-off needs a note while the figures differ, then records",
    async () => {
      page("hr", ["invoices"]);
      await screen.findByTestId("temp-invoice");
      const go = screen.getByRole("button",
        { name: "Mark ready for payables" }) as HTMLButtonElement;
      expect(go.disabled).toBe(true);
      fireEvent.change(screen.getByLabelText(
        "Why the invoice differs (required)"),
      { target: { value: "Agency billed a call-out" } });
      expect(go.disabled).toBe(false);
      await act(async () => { fireEvent.click(go); });
      expect((await screen.findByTestId("inv-ready")).textContent)
        .toContain("Ready for payables");
    });
});
