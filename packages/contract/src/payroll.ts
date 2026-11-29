import { z } from "zod";
import { ROUTE_NOT_CONFIRMED } from "./company";
import { ComponentCode, SifBucket } from "./employee";
import { ErrorCodeSchema } from "./errors";
import { PayRunApprovalChain } from "./payroll-chain";
import { Id, Money, Name, Period, Timestamp } from "./primitives";
import { TraceLine } from "./trace";

/** No sourced rule yet: listed on every pay run and payslip. */
export const NOT_COMPUTED_PAY = [
  "proration for partial months",
  "overtime premiums",
  "unpaid leave deductions",
  "deductions and deduction caps",
  "GPSSA pension contributions",
  "ILOE premiums",
  "notice pay",
] as const;

/**
 * No longer emitted: a leaver without serviceUnpaidLeaveDays is now
 * refused (SETTLEMENT_INPUT_REQUIRED). Kept so imports keep compiling.
 * @deprecated
 */
export const SERVICE_UNPAID_LEAVE_NOT_ENTERED =
  "unpaid leave over service (not entered)";

/** Shown on payslips, runs and payouts that carry reimbursements. */
export const REIMBURSEMENT_WPS_NOTE = "Reimbursements are not in the " +
  "WPS salary file. Pay them by separate transfer. Whether they must " +
  "go through WPS is not sourced.";

/** The same note for a tenant whose route is `unconfirmed`. */
export const REIMBURSEMENT_NOTE_UNCONFIRMED =
  `${REIMBURSEMENT_WPS_NOTE} ${ROUTE_NOT_CONFIRMED}`;

/** The note a run or payslip can carry: one per route that shows it. */
export const ReimbursementNote = z.union([
  z.literal(REIMBURSEMENT_WPS_NOTE),
  z.literal(REIMBURSEMENT_NOTE_UNCONFIRMED),
]);

export const PayRunEntry = z.object({
  employeeId: Id,
  componentOverrides: z
    .array(z.object({ code: ComponentCode, amount: Money }))
    .max(30)
    .optional(),
  oneOffs: z
    .array(z.object({
      code: ComponentCode,
      label: Name,
      amount: Money,
      sifBucket: SifBucket.exclude(["fixed"]),
    }))
    .max(30)
    .optional(),
  /** Input sanity limit (not a statutory value): 100 years of days. */
  unusedLeaveDays: z.number().int().min(0).max(36600).optional(),
  /**
   * Leavers only: unpaid leave days over the whole service, passed to
   * the gratuity calculation. Required for a leaver in the period (as
   * is unusedLeaveDays): omitted gives SETTLEMENT_INPUT_REQUIRED with
   * missing ["serviceUnpaidLeaveDays"]. Enter 0 when there was none.
   */
  serviceUnpaidLeaveDays: z.number().int().min(0).max(36600).optional(),
});
export type PayRunEntry = z.infer<typeof PayRunEntry>;

export const PayRunCreate = z.object({
  period: Period,
  entries: z.array(PayRunEntry).max(1000),
  /** Approved claims HR keeps out of this run (they stay approved). */
  excludeClaimIds: z.array(Id).max(500).optional(),
  /**
   * Make a run for a month before the latest signed-off one (refused
   * otherwise: deduction balances would be taken out of order). Audited.
   */
  allowEarlierPeriod: z.boolean().optional(),
});
export type PayRunCreate = z.infer<typeof PayRunCreate>;

export const PayRunProblem = z.object({
  employeeId: Id,
  code: ErrorCodeSchema,
  missing: z.array(z.string()),
});
export type PayRunProblem = z.infer<typeof PayRunProblem>;

/**
 * Something a run shows its signers (LEDGER 24bo). `stop`: the run is
 * not signed off while it stands (people who cannot be computed,
 * absence days nobody has decided), except `HELD_PAYEES`, which stops
 * the salary file (policy `hold`), not the sign-off. `review`:
 * listed for the second person (typed one-offs, a run nothing was
 * posted for). A count and a code; `amount` only for the typed total.
 */
export const RunAttention = z.object({
  code: z.enum(["HELD_PAYEES", "PEOPLE_NOT_COMPUTED", "ABSENCE_UNDECIDED",
    "ONE_OFFS_TYPED", "NOT_POSTED", "SHARED_ACCOUNTS"]),
  level: z.enum(["stop", "review"]),
  count: z.number().int().min(0),
  amount: Money.optional(),
});
export type RunAttention = z.infer<typeof RunAttention>;

export const PayRunStatus = z.enum(["draft", "approved", "void"]);

export const PayRun = z.object({
  id: Id,
  period: Period,
  status: PayRunStatus,
  createdBy: Id,
  approvedBy: Id.nullable(),
  createdAt: Timestamp,
  approvedAt: Timestamp.nullable(),
  inputHash: z.string().regex(/^[0-9a-f]{64}$/),
  employeeCount: z.number().int().min(0),
  gross: Money,
  notComputed: z.array(z.string()),
  /** The run's SIF file once generated (one per run), else null. */
  sifFileId: Id.nullable(),
  /** Approved expense claims paid with this run (outside gross). */
  reimbursementTotal: Money,
  claimCount: z.number().int().min(0),
  /** Submitted, undecided claims of in-scope employees at creation. */
  pendingClaimCount: z.number().int().min(0),
  /** REIMBURSEMENT_WPS_NOTE when the run pays claims, else null. */
  reimbursementNote: ReimbursementNote.nullable(),
  /**
   * Payees whose stored account fails the check, counted when the run
   * was made; a draft with any cannot be signed off. A count only,
   * never an account. Absent from older servers.
   */
  payeesWithInvalidIban: z.number().int().min(0).optional(),
  /**
   * For the approver: employees who are new, or whose salary, bank
   * details or labour id changed, since the last approved run (field
   * names only). Absent from older servers.
   */
  /**
   * The salary net the run computed (outside reimbursements). Absent on
   * a run made before computation: its pay is gross as entered.
   */
  net: Money.optional(),
  /** People computed but left out of the file for want of an account. */
  heldPayees: z.number().int().min(0).optional(),
  heldNet: Money.optional(),
  /**
   * The sign-off chain the run started under and who has signed which
   * step; absent for a run without a configured chain (two-step).
   */
  approvalChain: PayRunApprovalChain.optional(),
  /**
   * `none-recorded`: the company had no timesheet for the month, so no
   * overtime or rest-day pay was read. `timesheets`: every person had
   * an approved one.
   */
  timeInputs: z.enum(["none-recorded", "timesheets"]).optional(),
  /** What the signers must see first; absent from older servers. */
  attention: z.array(RunAttention).optional(),
  /**
   * People the run could not compute, each with the missing input by
   * name (never an amount). The run cannot be signed off while any.
   */
  uncomputed: z.array(PayRunProblem).optional(),
  changedSinceLastRun: z.array(z.object({
    employeeId: Id,
    fields: z.array(z.enum(["new", "salary", "bank", "labourPersonId"])),
  })).optional(),
});
export type PayRun = z.infer<typeof PayRun>;

/** Idempotency key for `POST /v1/pay-runs` (header names lower-case). */
export const PayRunCreateHeaders = z.object({
  "idempotency-key": z.string().min(1).max(100),
});

export const PayslipLine = z.object({
  code: ComponentCode,
  label: z.string(),
  amount: Money,
  sifBucket: SifBucket,
  kind: z.enum(["recurring", "override", "one-off"]),
  traceId: z.string(),
});
export type PayslipLine = z.infer<typeof PayslipLine>;

const SettlementComputed = z.object({
  status: z.literal("computed"),
  gratuity: Money,
  leavePay: Money,
  total: Money,
  outcome: z.enum(["paid", "not-eligible", "not-applicable"]),
  reason: z.string(),
  notComputed: z.array(z.string()),
  trace: z.array(TraceLine),
  explanation: z.object({
    en: z.string(),
    ar: z.string(),
    arReviewed: z.literal(false),
  }),
  includedInSif: z.literal(false),
});

const SettlementRefused = z.object({
  status: z.literal("refused"),
  code: z.string(),
  message: z.string(),
});

export const Settlement = z.discriminatedUnion("status", [
  SettlementComputed,
  SettlementRefused,
]);
export type Settlement = z.infer<typeof Settlement>;

export const PayslipDeduction = z.object({
  ref: z.string(),
  kind: z.string(),
  label: z.string(),
  amount: Money,
  traceId: z.string(),
});
export type PayslipDeduction = z.infer<typeof PayslipDeduction>;

export const PayslipDeferred = z.object({
  ref: z.string(),
  kind: z.string(),
  requested: Money,
  taken: Money,
  deferred: Money,
  reason: z.enum(["kind-cap", "overall-cap"]),
});
export type PayslipDeferred = z.infer<typeof PayslipDeferred>;

export const PayslipFlag = z.object({
  code: z.string(),
  message: z.string(),
  detail: z.record(z.string(), z.string()),
});
export type PayslipFlag = z.infer<typeof PayslipFlag>;

/** One approved expense claim: outside gross, inside net. */
export const ReimbursementLine = z.object({
  claimId: Id,
  label: z.string(),
  amount: Money,
  traceId: z.string(),
});
export type ReimbursementLine = z.infer<typeof ReimbursementLine>;

export const Payslip = z.object({
  id: Id,
  payRunId: Id,
  employeeId: Id,
  employeeName: z.string(),
  period: Period,
  lines: z.array(PayslipLine),
  gross: Money,
  net: Money,
  notComputed: z.array(z.string()),
  settlement: Settlement.nullable(),
  trace: z.array(TraceLine),
  /** Never in `lines`, `gross` or the SIF. net = salaryNet + total. */
  reimbursements: z.array(ReimbursementLine),
  reimbursementTotal: Money,
  salaryNet: Money,
  reimbursementNote: ReimbursementNote.nullable(),
  /**
   * Computed by the engine from stored records (LEDGER 24av); absent on
   * a payslip made before that. What came off pay after the caps.
   */
  deductions: z.array(PayslipDeduction).optional(),
  totalDeductions: Money.optional(),
  /** Unpaid days the engine counted in the month. */
  unpaidDays: z.number().int().min(0).optional(),
  /** Parts the caps deferred to a later month. */
  deferred: z.array(PayslipDeferred).optional(),
  flags: z.array(PayslipFlag).optional(),
  /** Computed, but not in the payment file: no account on file. */
  heldFromFile: z.literal("no-payment-account").nullable().optional(),
});
export type Payslip = z.infer<typeof Payslip>;
