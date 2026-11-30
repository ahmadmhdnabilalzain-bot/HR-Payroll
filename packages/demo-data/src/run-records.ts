import { unusedLeaveAtExit, type Allowance } from "@payroll/engine";
import { DEMO_PERIOD } from "./calendar";
import { buildDemoCompany } from "./company";
import { payslipInput } from "./pay-inputs";
import type { DemoEmployee } from "./types";

/**
 * The sample company's stored records, as a server pay run reads them:
 * salary, dates, account, pay terms, leave, overtime, loans. Only stored
 * facts cross over: no demo payslip, net or total does. The API's pay
 * run computes from these (golden tests) and the web reads the same
 * records, so both sides start from one source and never from copies.
 */
export const PERIOD = { year: DEMO_PERIOD.year, month: DEMO_PERIOD.month };

type Bucket = "fixed" | "housing" | "conveyance" | "medical" | "passage" |
  "otherAllowances";
const BUCKET: Record<Allowance["kind"], Bucket> = {
  housing: "housing", conveyance: "conveyance", medical: "medical",
  passage: "passage", other: "otherAllowances" };

/** September's raise paid late: October's one-off (AED 1,000.00). */
export const BACK_PAY = { code: "back-pay", label: "Back pay on basic " +
  "salary", amount: "1000.00", sifBucket: "otherAllowances" as const };

export function componentsOf(e: DemoEmployee) {
  return [{ code: "basic", label: "Basic salary", amount: e.basicMonthly,
    sifBucket: "fixed" as Bucket },
  ...e.allowances.map((a) => ({ code: a.code,
    label: `Allowance ${a.code}`, amount: a.monthly,
    sifBucket: BUCKET[a.kind] }))];
}

/**
 * A leaver's unused annual leave from the stored leave records and the
 * annual leave type's days a year, through the engine's one rule.
 */
export function unusedLeaveOfDemo(e: DemoEmployee,
  company = buildDemoCompany()) {
  if (e.leavingDate === null) return null;
  const year = e.leavingDate.slice(0, 4);
  const annual = company.leaveTypes.find((t) => t.id === "lt-annual")!;
  const takenHalves = company.leaveRequests.filter((r) =>
    r.employeeId === e.id && r.leaveTypeId === "lt-annual" &&
    r.status === "approved" && r.startDate.startsWith(year))
    .reduce((n, r) => n + r.halves, 0);
  const u = unusedLeaveAtExit({ joiningDate: e.joiningDate,
    lastWorkingDate: e.leavingDate, annualDays: annual.annualDays!,
    takenHalves });
  return { num: Number(u.num), den: Number(u.den),
    annualDays: annual.annualDays!, fullMonths: u.fullMonths,
    workedInLastMonth: u.workedInLastMonth,
    daysInLastMonth: u.daysInLastMonth, takenDays: u.takenDays };
}

/** The demo's stored leave, overtime and loan for `e`, as inputs. */
export function inputsOfDemo(e: DemoEmployee, company = buildDemoCompany()) {
  const i = payslipInput(e, PERIOD);
  return { terms: { probationEndDate: e.probationEndDate,
    normalHoursPerDay: 8, shiftWorker: false },
  absences: i.absences, overtime: i.overtime, restDayWork: i.restDayWork,
  sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0,
  deductions: [] as never[],
  loans: i.loans.map((l) => ({ id: `loan-${l.ref}`, ...l })),
  serviceUnpaidLeaveDays: 0, unusedLeave: unusedLeaveOfDemo(e, company),
  unrecordedDays: 0, unexplained: [] as string[],
  absenceDecisions: [] as never[],
  missing: [] as string[] };
}

export function snapshotEmployee(e: DemoEmployee,
  company = buildDemoCompany()) {
  const x = inputsOfDemo(e, company);
  return { employeeId: e.id, name: e.fullName, joiningDate: e.joiningDate,
    lastWorkingDate: e.leavingDate, workerClass: e.workerClass,
    salaryVersion: 1, components: componentsOf(e),
    unpaidLeaveDays: x.absences.filter((a) => a.kind === "unpaid").length,
    bank: e.iban === null ? null : { routingCode: e.routingCode,
      iban: e.iban.value },
    labourPersonId: e.labourPersonId, inputs: x };
}

/** Back pay and the leaver's settlement inputs, as run entries. */
export interface RunEntry { employeeId: string;
  oneOffs?: (typeof BACK_PAY)[]; serviceUnpaidLeaveDays?: number }

export function demoEntries(company = buildDemoCompany()) {
  return company.employees.flatMap((e): RunEntry[] => {
    if (e.cases.includes("back-pay")) {
      return [{ employeeId: e.id, oneOffs: [BACK_PAY] }];
    }
    if (e.cases.includes("leaver")) {
      return [{ employeeId: e.id, serviceUnpaidLeaveDays: 0 }];
    }
    return [];
  });
}

/** The whole run input for the sample company, built from records. */
export function demoRunRecords(company = buildDemoCompany()) {
  return { period: PERIOD,
    employees: company.employees.map((e) => snapshotEmployee(e, company)),
    entries: demoEntries(company), reimbursements: [] as never[],
    timeInputs: "timesheets" as const };
}
