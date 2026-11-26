import { z } from "zod";
import { PersonRef } from "./org";
import { PayRunEntry } from "./payroll";
import { Id, listOf, Money, Period, text, Timestamp } from "./primitives";
import { TraceLine } from "./trace";

/**
 * Plan 10 Task 6: bonus proposals from the company's own bonus plan
 * (Ruling 11). Owner and hr only; nothing here pays anyone.
 */
export const BONUS_NOTE = "Proposal only. Nothing is paid until HR adds " +
  "it to a pay run and the run is approved. Amounts come from your " +
  "company's bonus plan, not from law.";

export const PAY_INPUT_NOTE = "Copy this into the pay run yourself. If " +
  "the employee already has an entry in the run, add the one-off to it.";

export const BonusRounding = z.enum(["HALF_UP", "DOWN"]);

export const BonusPlanPut = z.object({
  bpsByRating: z.array(z.object({
    rating: z.number().int(),
    bps: z.number().int().min(0).max(100_000),
  })).min(1).max(10),
  rounding: BonusRounding,
  payPeriod: Period,
  label: text(1, 80),
});
export type BonusPlanPut = z.infer<typeof BonusPlanPut>;

export const BonusPlan = BonusPlanPut.extend({
  cycleId: Id,
  basis: z.literal("monthly-basic"),
  locked: z.boolean(),
  updatedBy: Id,
  updatedAt: Timestamp,
});
export type BonusPlan = z.infer<typeof BonusPlan>;

export const ProposalStatus = z.enum(["proposed", "approved", "rejected",
  "included"]);
export type ProposalStatus = z.infer<typeof ProposalStatus>;

export const PayCode = z.string().regex(/^bonus-[0-9a-f]{12}$/);

export const BonusProposal = z.object({
  id: Id,
  cycleId: Id,
  appraisalId: Id,
  employee: PersonRef,
  rating: z.number().int(),
  amount: Money,
  kind: z.enum(["plan", "edited"]),
  status: ProposalStatus,
  payCode: PayCode,
  payPeriod: Period,
  label: z.string(),
  trace: z.array(TraceLine),
  proposedBy: Id,
  editedBy: Id.nullable(),
  approvedBy: Id.nullable(),
  approvedAt: Timestamp.nullable(),
  payRunId: Id.nullable(),
  note: z.literal(BONUS_NOTE),
});
export type BonusProposal = z.infer<typeof BonusProposal>;
export const BonusProposalList = listOf(BonusProposal);

export const BonusGenerateResult = z.object({
  created: z.array(BonusProposal),
  existing: z.array(Id),
  skipped: z.array(z.object({ employeeId: Id,
    reason: z.enum(["employee-left", "no-basic-salary"]) })),
});

export const BonusEdit = z.object({ amount: Money, reason: text(3, 500) });
export type BonusEdit = z.infer<typeof BonusEdit>;
export const BonusReject = z.object({ reason: text(3, 500) });
export type BonusReject = z.infer<typeof BonusReject>;
export const BonusIncluded = z.object({ payRunId: Id });
export type BonusIncluded = z.infer<typeof BonusIncluded>;

export const BonusPayInput = z.object({
  proposalId: Id,
  entry: PayRunEntry,
  note: z.literal(PAY_INPUT_NOTE),
});
export type BonusPayInput = z.infer<typeof BonusPayInput>;
export const BonusPayInputList = listOf(BonusPayInput);

const Int = z.coerce.number().int();

export const BonusQuery = z.object({
  cycleId: Id.optional(),
  status: ProposalStatus.optional(),
  year: Int.min(2000).max(2100).optional(),
  month: Int.min(1).max(12).optional(),
});

export const PayInputQuery = z.object({
  year: Int.min(2000).max(2100),
  month: Int.min(1).max(12),
});
