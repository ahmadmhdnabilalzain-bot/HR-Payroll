import { z } from "zod";
import { Id, IsoDate, listOf, Money, Timestamp } from "./primitives";

/**
 * The stored records a pay run computes from, beyond salary, leave and
 * time (LEDGER 24av): a person's pay terms, and deductions and loans.
 * Owner and HR only; nobody else reads or writes them.
 */
export const PayTermsUpdate = z.object({
  /** null: HR states there is no probation to apply. */
  probationEndDate: IsoDate.nullable(),
  /** Normal hours in a working day; prices overtime. */
  normalHoursPerDay: z.number().int().min(1).max(24),
  shiftWorker: z.boolean(),
}).strict();
export type PayTermsUpdate = z.infer<typeof PayTermsUpdate>;

export const PayTerms = PayTermsUpdate.extend({
  employeeId: Id,
  updatedAt: Timestamp,
});
export type PayTerms = z.infer<typeof PayTerms>;

export const PAY_DEDUCTION_KINDS = ["loan", "overpayment", "violation",
  "damage", "court-debt", "scheme"] as const;
export const PayDeductionKind = z.enum(PAY_DEDUCTION_KINDS);

/** The engine's reference rule (and never the pension's own). */
const Ref = z.string().regex(/^[A-Za-z0-9-]{1,20}$/)
  .refine((r) => r.toLowerCase() !== "gpssa", "reserved");

/** A positive amount: at least one fil. */
const Positive = Money.refine((m) => m !== "0.00", "must be above zero");

export const PayDeductionCreate = z.object({
  employeeId: Id,
  kind: PayDeductionKind,
  ref: Ref,
  /** The whole amount: a loan's principal still owing, or the debt. */
  amount: Positive,
  /** A loan's monthly instalment; refused on any other kind. */
  instalment: Positive.optional(),
  /** Written consent is on file (the engine refuses a loan or scheme
   * without it where the rule needs it). */
  consentOnFile: z.boolean(),
}).strict().refine((b) => (b.kind === "loan") === (b.instalment !==
  undefined), { message: "a loan needs an instalment; nothing else has one",
  path: ["instalment"] });
export type PayDeductionCreate = z.infer<typeof PayDeductionCreate>;

export const PayDeduction = z.object({
  id: Id,
  employeeId: Id,
  kind: PayDeductionKind,
  ref: Ref,
  amount: Money,
  instalment: Money.nullable(),
  consentOnFile: z.boolean(),
  status: z.enum(["open", "cancelled"]),
  /** What approved runs have taken so far. */
  taken: Money,
  /** Amount less taken; zero means paid off. */
  remaining: Money,
  createdBy: Id,
  createdAt: Timestamp,
  cancelledAt: Timestamp.nullable(),
});
export type PayDeduction = z.infer<typeof PayDeduction>;

export const PayDeductionList = listOf(PayDeduction);

export const PayDeductionQuery = z.object({
  employeeId: Id.optional(),
  status: z.enum(["open", "cancelled"]).optional(),
});
export type PayDeductionQuery = z.infer<typeof PayDeductionQuery>;
