import { z } from "zod";
import { ComponentCode, SifBucket } from "./employee";
import { ErrorCodeSchema } from "./errors";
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
});
export type PayRunCreate = z.infer<typeof PayRunCreate>;

export const PayRunProblem = z.object({
  employeeId: Id,
  code: ErrorCodeSchema,
  missing: z.array(z.string()),
});
export type PayRunProblem = z.infer<typeof PayRunProblem>;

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
  reimbursementNote: z.literal(REIMBURSEMENT_WPS_NOTE).nullable(),
  /**
   * For the approver: employees who are new, or whose salary, bank
   * details or labour id changed, since the last approved run (field
   * names only). Absent from older servers.
   */
  /** Plan 11: a regular run or a correction of an approved run. */
  kind: z.enum(["regular", "correction"]).optional(),
  correctsRunId: Id.nullable().optional(),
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
  reimbursementNote: z.literal(REIMBURSEMENT_WPS_NOTE).nullable(),
  /**
   * Plan 11: `<verify url>#<code>` for an approved payslip (the code is
   * a verification code, not an electronic signature), else null.
   * Absent from older servers.
   */
  verificationUrl: z.string().nullable().optional(),
  /**
   * Plan 11 corrections: `superseded` once an approved correction
   * replaced it (`supersededBy` names the new payslip); a correction
   * payslip names the one it replaced in `correctionOf`.
   */
  status: z.enum(["current", "superseded"]).optional(),
  supersededBy: Id.nullable().optional(),
  correctionOf: Id.nullable().optional(),
});
export type Payslip = z.infer<typeof Payslip>;
