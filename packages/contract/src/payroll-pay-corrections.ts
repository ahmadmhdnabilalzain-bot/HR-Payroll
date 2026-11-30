import { z } from "zod";
import { Id, Money, Timestamp } from "./primitives";
import { ChainWho } from "./payroll-chain";

/**
 * A pay correction after sign-off (LEDGER 24ac pattern, spec sections 7
 * and 7a). The pay run, its snapshot and its sign-off are never
 * changed: the correction is its own record, prepared by one person and
 * signed off through the same chain as the run (a different person at
 * each step, a recent MFA code on the last).
 *
 * What a signed-off correction does, per person (lines of one person are
 * netted, the lines that change the salary file are set aside):
 *  - money owed to the person: a rectification Other payment;
 *  - money owed back: a deduction carried into the next month;
 *  - a line marked `onFile` changes what the salary file pays: the next
 *    file for the run replaces the current one (it is never edited).
 */
export const PayCorrectionStatus =
  z.enum(["draft", "signed-off", "declined", "void"]);
export type PayCorrectionStatus = z.infer<typeof PayCorrectionStatus>;

/** What was wrong in the run. */
export const PayCorrectionKind = z.enum(["overtime", "deduction", "other"]);
export type PayCorrectionKind = z.infer<typeof PayCorrectionKind>;

/** Which way the money goes. */
export const PayCorrectionDirection =
  z.enum(["owed-to-person", "owed-back"]);
export type PayCorrectionDirection = z.infer<typeof PayCorrectionDirection>;

const NonZeroMoney = Money.refine((v) => v !== "0.00",
  { message: "an amount of 0.00 changes nothing" });

export const PayCorrectionLineInput = z.object({
  employeeId: Id,
  kind: PayCorrectionKind,
  direction: PayCorrectionDirection,
  /** The difference, always positive; `direction` gives the sign. */
  amount: NonZeroMoney,
  /** The salary file's amount for this person changes (see above). */
  onFile: z.boolean().default(false),
  note: z.string().trim().max(200).optional(),
}).strict();
export type PayCorrectionLineInput = z.input<typeof PayCorrectionLineInput>;

export const PayCorrectionCreate = z.object({
  reason: z.string().trim().min(3).max(500),
  lines: z.array(PayCorrectionLineInput).min(1).max(200),
}).strict();
export type PayCorrectionCreate = z.input<typeof PayCorrectionCreate>;

export const PayCorrectionLine = z.object({
  id: Id,
  position: z.number().int().min(1),
  employeeId: Id,
  kind: PayCorrectionKind,
  direction: PayCorrectionDirection,
  amount: Money,
  onFile: z.boolean(),
  note: z.string().nullable(),
});
export type PayCorrectionLine = z.infer<typeof PayCorrectionLine>;

/** One seat of the chain and who signed it (null while open). */
export const PayCorrectionStep = z.object({
  position: z.number().int().min(1),
  who: ChainWho,
  mfaStepUp: z.boolean(),
  signedBy: Id.nullable(),
  signedAt: Timestamp.nullable(),
});
export type PayCorrectionStep = z.infer<typeof PayCorrectionStep>;

export const PayCorrectionEffectKind =
  z.enum(["rectification", "deduction", "salary-file"]);
export type PayCorrectionEffectKind = z.infer<typeof PayCorrectionEffectKind>;

/**
 * What signing off did for one person. A rectification is `pending`
 * until the Other payments service takes it over (`reference` is then
 * null); a deduction is `carried` into the next month's run; a salary
 * file line is `on-file` and shows in the run's next file.
 */
export const PayCorrectionEffect = z.object({
  kind: PayCorrectionEffectKind,
  employeeId: Id,
  direction: PayCorrectionDirection,
  amount: Money,
  status: z.enum(["pending", "created", "carried", "on-file"]),
  reference: z.string().nullable(),
});
export type PayCorrectionEffect = z.infer<typeof PayCorrectionEffect>;

export const PayCorrection = z.object({
  id: Id,
  payRunId: Id,
  status: PayCorrectionStatus,
  reason: z.string(),
  lines: z.array(PayCorrectionLine),
  /** Money owed to people and money owed back, over all lines. */
  totalOwedToPeople: Money,
  totalOwedBack: Money,
  preparedBy: Id,
  preparedAt: Timestamp,
  steps: z.array(PayCorrectionStep),
  /** The next position to sign; null once every step is signed. */
  next: z.number().int().min(1).nullable(),
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  /** Empty until signed off. */
  effects: z.array(PayCorrectionEffect),
  /** A signed-off line changes the file: the run's next file replaces it. */
  changesSalaryFile: z.boolean(),
});
export type PayCorrection = z.infer<typeof PayCorrection>;

export const PayCorrectionList = z.object({
  items: z.array(PayCorrection),
});
export type PayCorrectionList = z.infer<typeof PayCorrectionList>;

export const PayCorrectionQuery = z.object({
  status: PayCorrectionStatus.optional(),
});
export type PayCorrectionQuery = z.infer<typeof PayCorrectionQuery>;
