import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * The company's exit settings (LEDGER 24ck, 24cl): the default notice
 * period, the wage month used as the daily divisor, and the switch for
 * taking an allowance an employee owes. The notice range is the law's
 * (DL 33 of 2021 Art 43(1): 30 to 90 days; a literal copy of the
 * engine's bounds, a test compares). The divisor range 28 to 31 is our
 * choice, not the law's: the law gives no divisor.
 */
export const EXIT_NOTICE_MIN = 30;
export const EXIT_NOTICE_MAX = 90;
export const EXIT_DIVISOR_MIN = 28;
export const EXIT_DIVISOR_MAX = 31;

/** What an unset company gets: the figures the screens show today. */
export const EXIT_POLICY_DEFAULT = { noticeDays: 40, dailyDivisor: 30,
  deductOwed: true } as const;

const notice = z.number().int().min(EXIT_NOTICE_MIN)
  .max(EXIT_NOTICE_MAX);

export const ExitNoticeOverride = z.object({
  employeeId: Id,
  days: notice,
});
export type ExitNoticeOverride = z.infer<typeof ExitNoticeOverride>;

export const ExitPolicyView = z.object({
  noticeDays: notice,
  dailyDivisor: z.number().int().min(EXIT_DIVISOR_MIN)
    .max(EXIT_DIVISOR_MAX),
  deductOwed: z.boolean(),
  noticeOverrides: z.array(ExitNoticeOverride),
  /** False until an owner or hr saves the settings once. */
  configured: z.boolean(),
  setAt: Timestamp.nullable(),
});
export type ExitPolicyView = z.infer<typeof ExitPolicyView>;

export const ExitPolicyUpdate = z.object({
  noticeDays: notice.optional(),
  dailyDivisor: z.number().int().min(EXIT_DIVISOR_MIN)
    .max(EXIT_DIVISOR_MAX).optional(),
  deductOwed: z.boolean().optional(),
}).refine((b) => Object.keys(b).length > 0,
  { message: "at least one setting" });
export type ExitPolicyUpdate = z.infer<typeof ExitPolicyUpdate>;

/** `days: null` removes the person's own notice (the default applies). */
export const ExitNoticeOverrideUpdate = z.object({
  days: notice.nullable(),
});
export type ExitNoticeOverrideUpdate =
  z.infer<typeof ExitNoticeOverrideUpdate>;

/** The settings a stored settlement was made under (for that person). */
export const ExitPolicyApplied = z.object({
  noticeDays: notice,
  /** True when the person's own notice replaced the company default. */
  noticeFromOverride: z.boolean(),
  dailyDivisor: z.number().int().min(EXIT_DIVISOR_MIN)
    .max(EXIT_DIVISOR_MAX),
  deductOwed: z.boolean(),
});
export type ExitPolicyApplied = z.infer<typeof ExitPolicyApplied>;

/**
 * The leaver's settlement document: signed (on paper by HR, or typed by
 * the leaver) or refused. A signature says the lines were read; it is
 * not a payment receipt. It is made on one settlement version: a new
 * version leaves the signature out of date.
 */
export const SignatureOutcome = z.enum(["signed", "refused"]);
export type SignatureOutcome = z.infer<typeof SignatureOutcome>;
export const SignatureMethod = z.enum(["paper", "typed"]);
export type SignatureMethod = z.infer<typeof SignatureMethod>;

export const ExitSignatureInput = z.object({
  outcome: SignatureOutcome,
  method: SignatureMethod,
  /** Typed method only: the leaver's name as on their record. */
  typedName: z.string().trim().min(1).max(200).optional(),
  note: z.string().trim().min(1).max(500).optional(),
});
export type ExitSignatureInput = z.infer<typeof ExitSignatureInput>;

export const ExitSignature = z.object({
  outcome: SignatureOutcome,
  method: SignatureMethod,
  settlementVersion: z.number().int().min(1),
  recordedBy: Id,
  recordedAt: Timestamp,
});
export type ExitSignature = z.infer<typeof ExitSignature>;

export const ExitSignatureView = z.object({
  exitId: Id,
  /** The live record, or null (none yet, or undone). */
  signature: ExitSignature.nullable(),
  /** The record is for an older settlement than the stored one. */
  outOfDate: z.boolean(),
  /** True until a current "signed" record exists: cancellation waits. */
  cancellationLocked: z.boolean(),
});
export type ExitSignatureView = z.infer<typeof ExitSignatureView>;
