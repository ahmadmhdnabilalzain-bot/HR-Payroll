import { z } from "zod";
import { PayRunApprovalChain, PayRunChain, PayRunChainInput } from
  "./payroll-chain";
import { Id, IsoDate, Money, Timestamp, listOf, text } from "./primitives";

/**
 * Other payments (LEDGER 24ba, spec 10a): anything paid that is not the
 * month's payroll. NOT A PAYROLL: it is never a pay run, never in a
 * run's totals, its file or its journal, and every response and export
 * says so (`notAPayroll`, `label`). It has its own sign-off chain
 * (same steps, same two rules: a different person each step, a recent
 * MFA code on the last), its own payment record and its own statement
 * check. Amounts are masked for a reader who may not see pay.
 */
export const NOT_A_PAYROLL = "Not a payroll";

export const OtherPayType = z.enum(["bonus", "commission", "settlement",
  "reimbursement", "rectification"]);
export type OtherPayType = z.infer<typeof OtherPayType>;

/** A returned line, or an error found in a run that was paid. */
export const OtherPayRectKind = z.enum(["rejected-line", "pay-error"]);
export type OtherPayRectKind = z.infer<typeof OtherPayRectKind>;

export const OtherPayStatus = z.enum(["draft", "signed-off", "paid",
  "declined", "void"]);
export type OtherPayStatus = z.infer<typeof OtherPayStatus>;

/**
 * A payment in another currency: the original amount, and the rate in
 * AED per one unit. The server converts once (rounded half up into
 * fils) and keeps all three with the fils.
 */
export const OtherPayForeign = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/).refine((c) => c !== "AED",
    { message: "the company currency is not a foreign currency" }),
  original: Money,
  rate: z.string().regex(/^\d{1,6}(\.\d{1,8})?$/),
}).strict();
export type OtherPayForeign = z.infer<typeof OtherPayForeign>;

export const OtherPayRectificationInput = z.object({
  payRunId: Id,
  kind: OtherPayRectKind,
  /** The line of the issued file that came back (rejected-line). */
  returnedLine: z.number().int().min(1).max(99999).optional(),
  /** The returned line's own amount; it must equal the payment. */
  returnedAmount: Money.optional(),
}).strict();

export const OtherPaymentCreate = z.object({
  type: OtherPayType,
  employeeId: Id,
  /** AED. Exactly one of `amount` and `foreign`. */
  amount: Money.optional(),
  foreign: OtherPayForeign.optional(),
  reason: text(3, 300),
  rectification: OtherPayRectificationInput.optional(),
}).strict().superRefine((b, ctx) => {
  const issue = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });
  if ((b.amount === undefined) === (b.foreign === undefined)) {
    issue("amount", "give the amount in AED or the foreign amount");
  }
  if ((b.type === "rectification") !== (b.rectification !== undefined)) {
    issue("rectification", "a rectification names its run, and only it");
    return;
  }
  const r = b.rectification;
  if (r === undefined) return;
  if ((r.kind === "rejected-line") !== (r.returnedLine !== undefined)) {
    issue("rectification", "a returned line names its line number");
  }
  if (r.returnedAmount !== undefined && r.kind !== "rejected-line") {
    issue("rectification", "only a returned line has its own amount");
  }
});
export type OtherPaymentCreate = z.infer<typeof OtherPaymentCreate>;

export const OtherPayDeclineInput = z.object({
  reason: text(3, 300),
}).strict();
export type OtherPayDeclineInput = z.infer<typeof OtherPayDeclineInput>;

/** The institution's reference, typed by the person who recorded it. */
export const OtherPayPaymentInput = z.object({
  reference: text(2, 80),
}).strict();
export type OtherPayPaymentInput = z.infer<typeof OtherPayPaymentInput>;

/** One line of the bank statement, as the person read it. */
export const OtherPayStatementInput = z.object({
  reference: text(2, 80),
  date: IsoDate,
  amount: Money,
  direction: z.enum(["debit", "credit"]).default("debit"),
}).strict();
export type OtherPayStatementInput = z.infer<typeof OtherPayStatementInput>;

export const OtherPayChainInput = PayRunChainInput.extend({}).strict();
export type OtherPayChainInput = z.infer<typeof OtherPayChainInput>;

/** Same shape as the pay run's chain, its own setting. */
export const OtherPayChain = PayRunChain.extend({});
export type OtherPayChain = z.infer<typeof OtherPayChain>;

export const OtherPayment = z.object({
  id: Id,
  /** Always true: an Other payment is never a payroll. */
  notAPayroll: z.literal(true),
  label: z.literal(NOT_A_PAYROLL),
  type: OtherPayType,
  employeeId: Id,
  /** AED; null when the reader may not see pay. */
  amount: Money.nullable(),
  currency: z.string(),
  foreign: z.object({
    currency: z.string(),
    original: Money.nullable(),
    rate: z.string(),
  }).nullable(),
  reason: z.string(),
  rectification: z.object({
    payRunId: Id,
    kind: OtherPayRectKind,
    returnedLine: z.number().int().nullable(),
    returnedAmount: Money.nullable(),
  }).nullable(),
  status: OtherPayStatus,
  preparedBy: Id,
  createdAt: Timestamp,
  signedOffBy: Id.nullable(),
  signedOffAt: Timestamp.nullable(),
  declined: z.object({ by: Id, at: Timestamp, reason: z.string() })
    .nullable(),
  voided: z.object({ by: Id, at: Timestamp }).nullable(),
  payment: z.object({ reference: z.string(), paidBy: Id,
    paidAt: Timestamp }).nullable(),
  statementMatch: z.object({ statementReference: z.string(),
    statementDate: IsoDate, matchedBy: Id, matchedAt: Timestamp })
    .nullable(),
  approvalChain: PayRunApprovalChain,
});
export type OtherPayment = z.infer<typeof OtherPayment>;

export const OtherPaymentList = listOf(OtherPayment);
export type OtherPaymentList = z.infer<typeof OtherPaymentList>;

/** The payment file (`text/plain`): the payment as an instruction. */
export const OtherPaymentFileText = z.string();

/** First line of the payment file and of every export. */
export const OTHER_PAY_FILE_STATEMENT =
  "Not a payroll. Sample layout. Not confirmed by any bank test.";
