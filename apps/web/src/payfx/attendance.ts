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
  carriedOvertimePay,
  DEFAULT_PAYROLL_PACKS,
  EARLY_LEAVE_REF,
  fils,
  planAttendancePay,
  withAttendancePay,
  type AttendanceDayIn,
  type AttendancePayPlan,
  type AttendancePayPolicy,
  type AttendanceWindow,
  type Fils,
  type Payslip,
  type PayslipInput,
  type TraceLine,
  type Traced,
} from "@payroll/engine";

/**
 * Attendance into the run month's payslips (24bl, 24ch, gap 16). The
 * engine plans what the attendance days ask for under the company's
 * policies and the cut-off day (`planAttendancePay`), the payslip is
 * worked out again with it (`calculatePayslip`, whose Article 25 caps
 * decide what an early-leaving deduction may take), and extra hours
 * of the month before are priced on their own month. Nothing is worked
 * out by hand but additions of fils. With the default policies (flag
 * only) every row has no pay effect and the payslips are untouched.
 */
export interface AttRow {
  employeeId: string;
  plan: AttendancePayPlan;
  paid: boolean;
  before: Payslip;
  after: Payslip;
  /** Asked for by the policy; the cap may take less. */
  shortAsked: Fils;
  shortTaken: Fils;
  shortDeferred: Fils;
  /** Overtime pay added for extra hours in the run month. */
  extraPay: Fils;
  /** Overtime pay for extra hours of the month before (cut-off day). */
  carriedPay: Fils;
  netBefore: Fils;
  netAfter: Fils;
  trace: TraceLine[];
}

export interface AttRun {
  month: string;
  window: AttendanceWindow;
  rows: AttRow[];
  netBefore: Fils;
  netAfter: Fils;
  /** The rules' scope, for the explain drawer. */
  scope: string;
}

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, x) => n + x, 0n));

function traced(e: DemoEmployee, input: PayslipInput): Traced<Payslip> {
  return e.workerClass === "uae-national"
    ? payslipWithoutPension(input)
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS);
}

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const overtimeOf = (p: Payslip): Fils => sum(p.earnings.filter((l) =>
  l.kind === "overtime").map((l) => l.amount));

function rowOf(e: DemoEmployee, when: { year: number; month: number },
  days: readonly AttendanceDayIn[], policy: AttendancePayPolicy,
  cutoffDay: number | null): AttRow {
  const input = payslipInput(e, when);
  const paidOt = new Map(input.overtime.map((o) => [o.date, o.minutes]));
  const filled = days.map((x) => ({ ...x,
    paidOvertime: x.paidOvertime + (paidOt.get(x.date) ?? 0) }));
  const plan = planAttendancePay(input, filled, policy, cutoffDay,
    DEFAULT_PAYROLL_PACKS);
  const b = traced(e, input);
  const changed = withAttendancePay(input, plan);
  const a = changed === input ? b : traced(e, changed);
  const carried = carriedOvertimePay(input, plan, DEFAULT_PAYROLL_PACKS);
  const mine = (l: { traceId: string }) =>
    l.traceId.endsWith(`#${EARLY_LEAVE_REF}`);
  const shortTaken = sum(a.value.deductions.filter(mine)
    .map((l) => l.amount));
  const shortDeferred = sum(a.value.deferred.filter((x) =>
    x.ref === EARLY_LEAVE_REF).map((x) => x.deferred));
  const trace = [...plan.trace, ...carried.trace,
    ...a.trace.filter((l) => mine({ traceId: l.id }) ||
      l.id.startsWith("earn.overtime") || l.id === "cap.base" ||
      l.id.startsWith("cap."))];
  return { employeeId: e.id, plan, paid: true, before: b.value,
    after: a.value, shortAsked: plan.deduction?.amount ?? fils(0n),
    shortTaken, shortDeferred,
    extraPay: fils(overtimeOf(a.value) - overtimeOf(b.value)),
    carriedPay: carried.amount, netBefore: b.value.net,
    netAfter: fils(a.value.net + carried.amount), trace };
}

/** The run month's attendance effect, person by person. Only people
 * with a short or an extra day in the window are listed. */
export function attendanceRunOf(c: DemoCompany,
  days: ReadonlyMap<string, readonly AttendanceDayIn[]>,
  policy: AttendancePayPolicy, cutoffDay: number | null): AttRun {
  const when = { year: c.payRun.year, month: c.payRun.month };
  const rows: AttRow[] = [];
  for (const [id, list] of [...days].sort((x, y) =>
    x[0].localeCompare(y[0]))) {
    const e = c.employees.find((x) => x.id === id);
    if (e === undefined || !employedIn(e, when.year, when.month)) continue;
    const r = rowOf(e, when, list, policy, cutoffDay);
    if (r.plan.shortMinutes > 0 || r.plan.extraMinutes > 0) rows.push(r);
  }
  return { month: `${MONTHS[when.month - 1]} ${when.year}`,
    window: attendanceWindow(when.year, when.month, cutoffDay),
    rows, netBefore: sum(rows.map((r) => r.netBefore)),
    netAfter: sum(rows.map((r) => r.netAfter)), scope: c.rulesScope };
}
