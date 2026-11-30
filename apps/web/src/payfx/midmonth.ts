import {
  employedIn,
  payslipInput,
  payslipWithoutPension,
  type DemoCompany,
  type DemoEmployee,
} from "@payroll/demo-data";
import {
  attendanceWindow,
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  fils,
  splitMidMonth,
  withMidMonthChange,
  type AttendanceWindow,
  type Fils,
  type MidMonthSplit,
  type Payslip,
  type PayslipInput,
  type TraceLine,
  type Traced,
} from "@payroll/engine";

/**
 * A mid-month salary change into the run month's payslip (PAY-031).
 * The engine splits the month by calendar days between the old and the
 * new basic and allowances (`splitMidMonth`), the payslip is worked out
 * again with the blended pay (`calculatePayslip`, so every cap and
 * contribution follows), and the net is compared. Nothing is worked
 * out by hand but additions of fils. With the default policy ("flag")
 * `applied` is false on every row and no payslip is changed.
 */
export interface MidChangeIn {
  id: string;
  employeeId: string;
  newBasic: Fils;
  newAllowances: Fils;
  effective: string;
  signedOff: boolean;
}

export interface MidRow {
  id: string;
  employeeId: string;
  split: MidMonthSplit;
  /** True when the policy prorates and the change is signed off. */
  applied: boolean;
  before: Payslip;
  after: Payslip;
  netBefore: Fils;
  /** The net with the change, whether or not it is applied. */
  netIfProrated: Fils;
  /** The net the run now carries. */
  netAfter: Fils;
  trace: TraceLine[];
}

export interface MidPerson {
  employeeId: string;
  basic: Fils;
  allowances: Fils;
}

export interface MidRun {
  month: string;
  year: number;
  monthNo: number;
  window: AttendanceWindow;
  people: MidPerson[];
  /** The changes dated inside the run month, in the order entered. */
  rows: MidRow[];
  netBefore: Fils;
  netAfter: Fils;
  scope: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

function traced(e: DemoEmployee, input: PayslipInput): Traced<Payslip> {
  return e.workerClass === "uae-national"
    ? payslipWithoutPension(input)
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS);
}

function rowOf(e: DemoEmployee, when: { year: number; month: number },
  ch: MidChangeIn, prorate: boolean): MidRow {
  const input = payslipInput(e, when);
  const split = splitMidMonth(input, { effective: ch.effective,
    newBasic: ch.newBasic, newAllowances: ch.newAllowances },
  DEFAULT_PAYROLL_PACKS);
  const b = traced(e, input);
  const a = traced(e, withMidMonthChange(input, split));
  const applied = prorate && ch.signedOff;
  return { id: ch.id, employeeId: e.id, split, applied, before: b.value,
    after: a.value, netBefore: b.value.net, netIfProrated: a.value.net,
    netAfter: applied ? a.value.net : b.value.net,
    trace: [...split.trace, ...a.trace.filter((l) =>
      l.id.startsWith("earn.overtime"))] };
}

/** The changes dated inside the run month, person by person. A change
 * dated outside the month, or for someone not paid in it, is left out
 * (the page refuses to enter one). */
export function midMonthRunOf(c: DemoCompany,
  changes: readonly MidChangeIn[], policy: "flag" | "prorate"): MidRun {
  const when = { year: c.payRun.year, month: c.payRun.month };
  const key = `${when.year}-${String(when.month).padStart(2, "0")}`;
  const rows: MidRow[] = [];
  for (const ch of changes) {
    const e = c.employees.find((x) => x.id === ch.employeeId);
    if (e === undefined || !ch.effective.startsWith(key) ||
      !employedIn(e, when.year, when.month)) continue;
    rows.push(rowOf(e, when, ch, policy === "prorate"));
  }
  const people = c.payRun.payslips.flatMap((p): MidPerson[] => {
    const e = c.employees.find((x) => x.id === p.employeeId);
    if (e === undefined || !employedIn(e, when.year, when.month)) {
      return [];
    }
    const i = payslipInput(e, when);
    return [{ employeeId: e.id, basic: i.employee.basicMonthly,
      allowances: sum(i.employee.allowances.map((a) => a.monthly)) }];
  });
  return { month: `${MONTHS[when.month - 1]} ${when.year}`,
    year: when.year, monthNo: when.month,
    window: attendanceWindow(when.year, when.month, null), people, rows,
    netBefore: sum(rows.map((r) => r.netBefore)),
    netAfter: sum(rows.map((r) => r.netAfter)), scope: c.rulesScope };
}
