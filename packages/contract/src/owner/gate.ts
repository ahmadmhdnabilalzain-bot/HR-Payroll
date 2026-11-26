import { z } from "zod";
import {
  Id,
  IsoDate,
  listOf,
  Money,
  text,
  Timestamp,
} from "../primitives";

/** Plan 11 Task 2: the pre-pay gate (F1). */
export const GateSeverity = z.enum(["error", "review", "info"]);
export type GateSeverity = z.infer<typeof GateSeverity>;

export const GateCode = z.enum(["VARIANCE_EXPLAINED",
  "VARIANCE_UNEXPLAINED", "TOTAL_VARIANCE_HIGH", "NO_PREVIOUS_RUN",
  "EMPLOYEE_ADDED_AFTER_RUN", "SALARY_CHANGED_AFTER_RUN",
  "UNPAID_LEAVE_CHANGED", "LEAVE_PENDING", "CLAIMS_PENDING",
  "CONTRACT_MISMATCH", "CONTRACT_FIGURE_MISSING", "WPS_SETTINGS_MISSING",
  "WPS_BANK_DETAILS_MISSING", "WPS_ERROR", "WPS_WARNING",
  "DUPLICATE_BANK_ACCOUNT"]);
export type GateCode = z.infer<typeof GateCode>;

export const VarianceCause = z.enum(["NEW_JOINER", "LEAVER",
  "SALARY_CHANGED", "OVERRIDE", "ONE_OFF", "UNPAID_LEAVE", "NOT_IN_RUN"]);
export type VarianceCause = z.infer<typeof VarianceCause>;

/** No amounts, notes or bank values are ever in a finding. */
export const GateFinding = z.object({
  code: GateCode,
  severity: GateSeverity,
  employeeIds: z.array(Id),
  causes: z.array(VarianceCause),
  detail: z.record(z.string(), z.string()),
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  acknowledged: z.object({ by: Id, at: Timestamp }).nullable(),
});
export type GateFinding = z.infer<typeof GateFinding>;

export const GATE_STATEMENT = "Checks run by this system before " +
  "approval. Contract and variance checks are product checks, not " +
  "legal findings. The WPS check is a format dry run.";

export const GateReport = z.object({
  runId: Id,
  status: z.enum(["clear", "needs-review", "blocked"]),
  findings: z.array(GateFinding),
  checksNotRun: z.array(z.string()),
  computedAt: Timestamp,
  statement: z.literal(GATE_STATEMENT),
});
export type GateReport = z.infer<typeof GateReport>;

export const GateAcknowledge = z.object({
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  note: text(3, 500),
});
export type GateAcknowledge = z.infer<typeof GateAcknowledge>;

export const ContractSource = z.enum(["mohre-contract", "offer-letter",
  "other"]);

export const ContractSalary = z.object({
  id: Id,
  employeeId: Id,
  basic: Money,
  total: Money,
  effectiveFrom: IsoDate,
  source: ContractSource,
  createdBy: Id,
  createdAt: Timestamp,
});
export type ContractSalary = z.infer<typeof ContractSalary>;

/** The note is stored encrypted and never returned. */
export const ContractSalaryCreate = z.object({
  basic: Money,
  total: Money,
  effectiveFrom: IsoDate,
  source: ContractSource,
  note: text(0, 500).optional(),
});
export type ContractSalaryCreate = z.infer<typeof ContractSalaryCreate>;

export const ContractSalaryList = listOf(ContractSalary);
