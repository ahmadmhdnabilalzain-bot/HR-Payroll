import type {
  PayRunEntry,
  Period,
  SifBucket,
  WorkerClass,
} from "@payroll/contract";
import type {
  Absence,
  DeductionKind,
  Fils,
  OvertimeEntry,
  RestDayWork,
  WpsRoute,
} from "@payroll/engine";
import type { FrozenPolicy } from "./policy";

/**
 * The frozen shapes of a pay run's inputs. Pure types: the snapshot
 * built from stored records, sealed with the run and hashed into its
 * input hash. Money fields are bigint here and strings in JSON
 * (`openSnapshot` revives every one of them).
 */
export interface SnapshotComponent {
  code: string;
  label: string;
  amount: Fils;
  sifBucket: SifBucket;
}

/** A deduction request read from `pay_deductions` (not a loan). */
export interface SnapshotDeduction {
  id: string;
  ref: string;
  kind: DeductionKind;
  /** What is still to take: amount less earlier takes. */
  amount: Fils;
  consentOnFile: boolean;
}

/** A loan read from `pay_deductions`: instalment and balance left. */
export interface SnapshotLoan {
  id: string;
  ref: string;
  instalment: Fils;
  balance: Fils;
  consentOnFile: boolean;
}

/** From `employee_pay_terms`; null on the inputs means no row. */
export interface SnapshotTerms {
  probationEndDate: string | null;
  normalHoursPerDay: number;
  shiftWorker: boolean;
}

export type AbsenceDecisionKind = "justified-leave" | "unpaid-leave" |
  "unjustified";
export interface AbsenceDecision { date: string;
  decision: AbsenceDecisionKind }

/**
 * Everything the engine needs for one person beyond the stored salary,
 * as read when the run was made. `missing` names inputs that need a
 * person (never assumed); any name there stops the run.
 */
export interface SnapshotInputs {
  terms: SnapshotTerms | null;
  absences: Absence[];
  overtime: OvertimeEntry[];
  restDayWork: RestDayWork[];
  sickDaysUsedBefore: number;
  maternityDaysUsedBefore: number;
  deductions: SnapshotDeduction[];
  loans: SnapshotLoan[];
  /** Unpaid leave over the service, counted from records; null when a
   * half day makes the count a person's call. */
  serviceUnpaidLeaveDays: number | null;
  /**
   * A leaver's unused annual leave as an exact share of a day (engine
   * `unusedLeaveAtExit`, from the stored annual leave): null when not
   * a leaver of the month or no annual leave type is configured. A
   * run entry's whole days override it. LEDGER 24bg.
   */
  unusedLeave?: { num: number; den: number; annualDays: number;
    fullMonths: number; workedInLastMonth: number;
    daysInLastMonth: number; takenDays: number;
    /** Art 29(1)(b): service of six to twelve months. */
    firstYear?: boolean } | null;
  /** Scheduled work days with no record and no leave: never deducted,
   * said on the payslip. */
  unrecordedDays: number;
  /**
   * Scheduled work days with no record and no leave that HR has not yet
   * decided (LEDGER 24bo): a run with any is not signed off.
   */
  unexplained: string[];
  /** HR's decisions on unrecorded days of the month, as applied. */
  absenceDecisions: AbsenceDecision[];
  missing: string[];
}

export const EMPTY_INPUTS: SnapshotInputs = {
  terms: null, absences: [], overtime: [], restDayWork: [],
  sickDaysUsedBefore: 0, maternityDaysUsedBefore: 0, deductions: [],
  loans: [], serviceUnpaidLeaveDays: 0, unusedLeave: null,
  unrecordedDays: 0, unexplained: [], absenceDecisions: [], missing: [],
};

export interface SnapshotEmployee {
  employeeId: string;
  name: string;
  joiningDate: string;
  lastWorkingDate: string | null;
  workerClass: WorkerClass;
  salaryVersion: number;
  components: SnapshotComponent[];
  unpaidLeaveDays: number;
  /** As approved: the SIF is built from these, never from live rows. */
  bank: { routingCode: string; iban: string } | null;
  labourPersonId: string | null;
  /** Absent in a snapshot sealed before computation: read as empty. */
  inputs?: SnapshotInputs;
}

/** An approved expense claim paid with the run (outside gross). */
export interface SnapshotReimbursement {
  employeeId: string;
  claimId: string;
  title: string;
  amount: Fils;
}

/**
 * `none-recorded`: the company had no timesheet for the month, so no
 * time input was read (said on every payslip). `timesheets`: every
 * person needed an approved one.
 */
export type TimeInputs = "none-recorded" | "timesheets";

export interface RunSnapshot {
  period: Period;
  employees: SnapshotEmployee[];
  entries: PayRunEntry[];
  /** Sorted by claimId, so the input hash covers them. */
  reimbursements: SnapshotReimbursement[];
  timeInputs?: TimeInputs;
  /** The tenant's salary-file route when the run was made. */
  wpsRoute?: WpsRoute;
  /** The payroll policy version this run used (absent: defaults). */
  policy?: FrozenPolicy;
  /**
   * Inputs recorded after this moment are not in the run (they go to
   * the next month, LEDGER 24bo); absent: all inputs read were counted.
   */
  inputsAsOf?: string;
  /**
   * The company setting (24av) read when the run was made: a leaver's
   * settlement net joins the salary file as its own line. Present only
   * when on, so a run without it hashes as it always did.
   */
  settlementInFile?: true;
}
