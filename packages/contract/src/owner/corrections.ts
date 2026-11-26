import { z } from "zod";
import { ApprovalView } from "../approvals";
import { PayRunEntry } from "../payroll";
import {
  Id,
  listOf,
  Money,
  Period,
  SignedMoney,
  text,
  Timestamp,
} from "../primitives";

/**
 * Plan 11 Task 7: the correction record for an amended pay run (F11).
 * A negative difference is flagged, never deducted; no remedy and no
 * fine cover is promised (UQ16 tag O).
 */
export const PayCorrectionCategory = z.enum(["data-entry", "late-input",
  "engine-error", "other"]);
export type PayCorrectionCategory = z.infer<typeof PayCorrectionCategory>;

export const PayCorrectionCreate = z.object({
  category: PayCorrectionCategory,
  reason: text(10, 1000),
  entries: z.array(PayRunEntry).min(1).max(500),
});
export type PayCorrectionCreate = z.infer<typeof PayCorrectionCreate>;

export const RECOVERY_NOTE = "A negative difference is an overpayment. " +
  "It is not deducted automatically. Any recovery is a separate decision.";

const Pair = z.object({ gross: Money, net: Money });

export const PayCorrectionRow = z.object({
  employeeId: Id,
  employeeName: z.string(),
  before: Pair,
  after: Pair,
  delta: z.object({ gross: SignedMoney, net: SignedMoney }),
  lines: z.array(z.object({ code: z.string(), before: Money.nullable(),
    after: Money.nullable(), delta: SignedMoney })),
  settlementDelta: SignedMoney.nullable(),
});
export type PayCorrectionRow = z.infer<typeof PayCorrectionRow>;

const CorrectionBase = z.object({
  id: Id,
  originalRunId: Id,
  correctionRunId: Id,
  period: Period,
  category: PayCorrectionCategory,
  status: z.enum(["pending", "approved", "rejected", "cancelled"]),
  approval: ApprovalView.nullable(),
  totals: z.object({ grossDelta: SignedMoney, netDelta: SignedMoney,
    overpaymentCount: z.number().int().min(0) }),
  recoveryNote: z.literal(RECOVERY_NOTE),
  createdBy: Id,
  createdAt: Timestamp,
  closedAt: Timestamp.nullable(),
});

export const PayCorrection = CorrectionBase.extend({
  reason: z.string(),
  rows: z.array(PayCorrectionRow),
});
export type PayCorrection = z.infer<typeof PayCorrection>;

export const PayCorrectionSummary = CorrectionBase;
export type PayCorrectionSummary = z.infer<typeof PayCorrectionSummary>;
export const PayCorrectionSummaryList = listOf(PayCorrectionSummary);

export const PayCorrectionQuery = z.object({ payRunId: Id.optional() });
