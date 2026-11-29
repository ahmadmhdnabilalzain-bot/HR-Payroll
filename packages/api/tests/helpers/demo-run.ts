import type { PayRunEntry, SifBucket } from "@payroll/contract";
import type { Allowance } from "@payroll/engine";
import { buildDemoCompany } from "@payroll/demo-data/company";
import { DEMO_PERIOD } from "@payroll/demo-data/calendar";
import { payslipInput } from "@payroll/demo-data/pay-inputs";
import type { DemoCompany, DemoEmployee } from "@payroll/demo-data/types";
import type {
  RunSnapshot,
  SnapshotComponent,
  SnapshotEmployee,
} from "../../src/payroll/run-types";

/**
 * The demo company's records as the API's pay run reads them: the
 * stored salary, dates, account, pay terms, leave, overtime, loans.
 * Only stored facts cross over; no demo payslip, net or total does.
 * Shared by the pure golden test and the database one.
 */
export const demo: DemoCompany = buildDemoCompany();
export const PERIOD = { year: DEMO_PERIOD.year, month: DEMO_PERIOD.month };

const BUCKET: Record<Allowance["kind"], SifBucket> = {
  housing: "housing", conveyance: "conveyance", medical: "medical",
  passage: "passage", other: "otherAllowances" };

/** September's raise paid late: October's one-off (AED 1,000.00). */
export const BACK_PAY = { code: "back-pay", label: "Back pay on basic " +
  "salary", amount: "1000.00", sifBucket: "otherAllowances" as const };

export function componentsOf(e: DemoEmployee): SnapshotComponent[] {
  return [{ code: "basic", label: "Basic salary", amount: e.basicMonthly,
    sifBucket: "fixed" },
  ...e.allowances.map((a): SnapshotComponent => ({ code: a.code,
    label: `Allowance ${a.code}`, amount: a.monthly,
    sifBucket: BUCKET[a.kind] }))];
}

/** The demo's stored leave, overtime and loan for `e`, as inputs. */
export function inputsOfDemo(e: DemoEmployee) {
  const i = payslipInput(e, PERIOD);
  return { terms: { probationEndDate: e.probationEndDate,
    normalHoursPerDay: 8, shiftWorker: false },
  absences: i.absences, overtime: i.overtime, restDayWork: i.restDayWork,
  sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0,
  deductions: [],
  loans: i.loans.map((l) => ({ id: `loan-${l.ref}`, ...l })),
  serviceUnpaidLeaveDays: 0, unrecordedDays: 0,
  missing: [] as string[] };
}

export function snapshotEmployee(e: DemoEmployee): SnapshotEmployee {
  const x = inputsOfDemo(e);
  return { employeeId: e.id, name: e.fullName, joiningDate: e.joiningDate,
    lastWorkingDate: e.leavingDate, workerClass: e.workerClass,
    salaryVersion: 1, components: componentsOf(e),
    unpaidLeaveDays: x.absences.filter((a) => a.kind === "unpaid").length,
    bank: e.iban === null ? null : { routingCode: e.routingCode,
      iban: e.iban.value },
    labourPersonId: e.labourPersonId, inputs: x };
}

/** Back pay and the leaver's settlement inputs, as run entries. */
export function demoEntries(): PayRunEntry[] {
  return demo.employees.flatMap((e): PayRunEntry[] => {
    if (e.cases.includes("back-pay")) {
      return [{ employeeId: e.id, oneOffs: [BACK_PAY] }];
    }
    if (e.cases.includes("leaver")) {
      // Whole days: the engine's settlement takes whole days; the demo
      // counts 18.71 (see the golden test for the gap).
      return [{ employeeId: e.id, unusedLeaveDays: 19,
        serviceUnpaidLeaveDays: 0 }];
    }
    return [];
  });
}

export function demoSnapshot(): RunSnapshot {
  return { period: PERIOD,
    employees: demo.employees.map(snapshotEmployee),
    entries: demoEntries(), reimbursements: [],
    timeInputs: "timesheets" };
}

