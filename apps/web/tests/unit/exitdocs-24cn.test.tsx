import { mulDiv, fils, noticeServed, routeDues } from "@payroll/engine";
import { cleanup, configure, render, screen, waitFor }
  from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Suspense } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import type { AbsenceRecord } from "../../src/absence/state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildTimeSource } from "../../src/demo/data/time";
import { DemoProvider, INITIAL, type DemoState }
  from "../../src/demo/state";
import {
  buildDoc,
  CHOICE_INITIAL,
  noticeFor,
  resolveChoice,
  type DocInputs,
} from "../../src/exitdocs/model";
import { RouteBox } from "../../src/exitdocs/RouteBox";
import { noticeRecordOf, servedFor } from "../../src/exitdocs/served";
import { CHOICES_DEFAULT } from "../../src/exitdocs/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPay } from "../../src/pay/load";
import { ToastProvider } from "../../src/ui/Toast";

configure({ asyncUtilTimeout: 8000 });
beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* storage may be blocked */ }
});
afterEach(cleanup);
beforeAll(async () => { await loadPay(); }, 60000);

const source = buildDemoSource();
const d = source.at({});
const t = buildTimeSource().data;
const x = buildPayView().settlements[0]!;
const wage = d.papers.contractSalary(x.employeeId)!;
const hrState: DemoState = { ...INITIAL, role: "hr" };
const settlement = { gratuity: x.gratuity, leavePay: x.leavePay };

const absence = (date: string, kind: AbsenceRecord["kind"] =
  "unauthorised"): AbsenceRecord => ({ id: `abs-${date}`,
  employeeId: x.employeeId, kind, startDate: date, endDate: date, days: 1,
  reason: "", origin: "hr", noShowKey: null, proofNeeded: false,
  proof: null, recordedBy: "emp-001", role: "hr", recordedOn: date,
  voided: false });

const docFor = (s: DemoState, over: Partial<DocInputs> = {}) => {
  const period = noticeFor(s, x.employeeId);
  const served = servedFor(d, s, t, x.employeeId, period);
  return { served, built: buildDoc({ route: "resignation",
    noticeDays: period, noticeServedDays: served.derivable
      ? served.served : null, wage, settlement, dues: undefined,
    ...over }) };
};

describe("nothing is typed: the days served come from the records", () => {
  it("the issue form's choice has no field for days served", () => {
    expect(Object.keys(CHOICE_INITIAL)).not.toContain("served");
    const r = resolveChoice(CHOICE_INITIAL, hrState.exitPolicy, 40);
    expect(Object.keys(r)).not.toContain("served");
  });

  it("the form has no input for it, only a read-only basis", async () => {
    const served = servedFor(d, hrState, t, x.employeeId, 40);
    render(
      <LocaleProvider>
        <DemoProvider source={source}>
          <ToastProvider>
            <Suspense fallback={null}>
              <RouteBox employeeId={x.employeeId} value={CHOICE_INITIAL}
                served={served} onChange={() => undefined} />
            </Suspense>
          </ToastProvider>
        </DemoProvider>
      </LocaleProvider>);
    await waitFor(() => expect(screen.getByTestId("notice-served"))
      .toBeTruthy());
    const box = screen.getByTestId("notice-served");
    expect(box.querySelectorAll("input, select, textarea").length).toBe(0);
    expect(box.textContent).toContain("Derived from the attendance " +
      "record: 40 of 40 notice days");
    expect(screen.queryByRole("textbox", { name: /days of notice served/i }))
      .toBeNull();
  });

  it("no source file takes a typed count of days served", () => {
    const read = (f: string): string => readFileSync(
      join(process.cwd(), "src", "exitdocs", f), "utf8");
    const form = read("RouteBox.tsx");
    expect(form).not.toMatch(/set\(\{\s*served/);
    expect(form).not.toMatch(/value=\{[^}]*served/);
    // The reducer actions carry a policy patch, a contract notice and an
    // issued draft: none is a count of days served.
    const state = read("state.ts");
    expect(state).not.toMatch(/type: "[a-z-]*served[a-z-]*"/);
    expect(read("model.ts")).not.toMatch(/c\.served|served: string/);
  });
});

describe("the days served are derived from the attendance record", () => {
  it("reads the seeded leaver's notice from the ending on record", () => {
    const rec = noticeRecordOf(d, hrState, x.employeeId)!;
    expect(rec).toEqual({ start: "2026-09-05", last: "2026-10-15" });
    expect(d.moves.endings().find((e) => e.employeeId === x.employeeId)!
      .noticeDays).toBe(40);
  });

  it("is 40 of 40 for the seeded leaver, with the basis counted", () => {
    const s = servedFor(d, hrState, t, x.employeeId, 40);
    expect(s).toMatchObject({ derivable: true, elapsed: 40, served: 40,
      shortfall: 0 });
    // 1 to 15 October: 11 working days logged. Rest days: 4 in October
    // and 7 in September. The 18 September working days come before the
    // attendance record begins, so no absence is on record for them.
    expect(s.counts).toEqual({ worked: 11, leave: 0, off: 11, absent: 0,
      "no-record": 18 });
    expect(s.coversFrom).toBe("2026-10-01");
  });

  it("an unauthorised or unpaid absence is a day not served", () => {
    const s: DemoState = { ...hrState, absences: [absence("2026-10-05"),
      absence("2026-10-06", "unpaid")] };
    const r = servedFor(d, s, t, x.employeeId, 40);
    expect(r.counts.absent).toBe(2);
    expect([r.served, r.shortfall]).toEqual([38, 2]);
  });

  it("paid leave on the record counts as served; a voided record not", () => {
    const sick = absence("2026-10-05", "sick");
    const gone = { ...absence("2026-10-06"), voided: true };
    const r = servedFor(d, { ...hrState, absences: [sick, gone] }, t,
      x.employeeId, 40);
    expect(r.counts.leave).toBe(1);
    expect(r.counts.absent).toBe(0);
    expect(r.shortfall).toBe(0);
  });

  it("a person with no ending on record cannot be derived", () => {
    const other = d.people.people().find((q) =>
      q.id !== x.employeeId)!.id;
    const r = servedFor(d, hrState, t, other, 40);
    expect(r.derivable).toBe(false);
    const b = buildDoc({ route: "resignation", noticeDays: 40,
      noticeServedDays: null, wage, settlement, dues: undefined });
    expect(b.lines.find((l) => l.id === "allowance-no-notice"))
      .toMatchObject({ status: "needs-hr", amount: null, inTotal: false });
    expect(b.lines.some((l) => l.id === "allowance-owed")).toBe(false);
    expect(b.total).toBe(x.total);
  });
});

describe("the shortfall is computed from the records only", () => {
  it("is the notice period less the days served", () => {
    const s: DemoState = { ...hrState, absences: [absence("2026-10-05"),
      absence("2026-10-06"), absence("2026-10-07")] };
    const { served, built } = docFor(s);
    expect(served.shortfall).toBe(3);
    const owed = built.lines.find((l) => l.id === "allowance-owed")!;
    expect(owed.amount).toBe(mulDiv(wage, 3n, 30n, "HALF_UP"));
  });

  it("a longer contract notice than the days given is short", () => {
    const s: DemoState = { ...hrState, noticeOverrides: {
      [x.employeeId]: 60 } };
    const { served } = docFor(s);
    expect([served.period, served.served, served.shortfall])
      .toEqual([60, 40, 20]);
  });

  it("the owed allowance follows the deduction switch", () => {
    const s: DemoState = { ...hrState, absences: [absence("2026-10-05"),
      absence("2026-10-06"), absence("2026-10-07")] };
    const on = docFor(s).built;
    const off = docFor(s, { choices: { ...CHOICES_DEFAULT,
      clientDeduct: false } }).built;
    const cut = mulDiv(wage, 3n, 30n, "HALF_UP");
    expect(on.lines.some((l) => l.id === "allowance-owed")).toBe(true);
    expect(on.total).toBe(fils(x.total - cut));
    expect(off.lines.some((l) => l.id === "allowance-owed")).toBe(true);
    expect(off.lines.some((l) => l.id === "allowance-deduction")).toBe(false);
    expect(off.total).toBe(x.total);
    const removed = docFor(s, { choices: { ...CHOICES_DEFAULT,
      deductRemoved: true, deductReason: "Agreed with the manager" } })
      .built;
    expect(removed.total).toBe(x.total);
    expect(removed.lines.some((l) => l.id === "allowance-deduction-off"))
      .toBe(true);
  });

  it("the closure line HR adds stays, with its reason", () => {
    const r = routeDues({ route: "closure", lastWageMonthly: wage,
      noticeDays: 40, noticeServedDays: 40, hrNoticeDays: 10 });
    expect(r.value.dues.some((q) => q.id === "allowance-closure-hr"))
      .toBe(true);
  });
});

describe("the headline does not move at the default", () => {
  it("the leaver's document is 191,702.27 with no allowance line", () => {
    const { built, served } = docFor(hrState);
    expect(served.shortfall).toBe(0);
    expect(x.total).toBe(19170227n);
    expect(built.total).toBe(19170227n);
    expect(built.lines.some((l) => l.id.startsWith("allowance"))).toBe(false);
  });

  it("the pay run is unchanged", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
  });

  it("the old 31-day story, from the same records, was 9 days short", () => {
    // The ending used to be 14 Sep to 15 Oct: 31 days. Derived from the
    // same attendance record that is 31 of 40, nine short, and the
    // allowance (taken from the settlement by default) moved the total.
    const old = noticeServed({ start: "2026-09-14", lastWorking: "2026-10-15",
      period: 40, kindOf: (day) => day < "2026-10-01" ? "no-record"
        : "worked" });
    expect([old.served, old.shortfall]).toEqual([31, 9]);
    const b = buildDoc({ route: "resignation", noticeDays: 40,
      noticeServedDays: old.served, wage, settlement, dues: undefined });
    const cut = mulDiv(wage, 9n, 30n, "HALF_UP");
    expect(b.lines.find((l) => l.id === "allowance-owed")!.amount).toBe(cut);
    expect(b.total).toBe(fils(x.total - cut));
    // AED 12,870.00 taken; the document would read 178,832.27.
    expect(cut).toBe(1287000n);
    expect(b.total).toBe(17883227n);
  });
});
