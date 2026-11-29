import { z } from "zod";
import { FinanceGrant } from "./ledger-grants";
import { LedgerMoney } from "./ledger-money";

/**
 * Wire types for the journal core (slice A1a, spec 3.3). No route
 * serves them yet; they pin the shapes the database checks (a test
 * compares them with migrations 1803 to 1805).
 */
export const PERIOD_STATUSES = ["open", "soft-closed", "closed"] as const;
export const PeriodStatus = z.enum(PERIOD_STATUSES);
export type PeriodStatus = z.infer<typeof PeriodStatus>;

export const JOURNAL_ORIGINS = ["system", "manual"] as const;
export const LOCK_EXCEPTION_KINDS = ["reopen", "post"] as const;
export const LOCK_EXCEPTION_STATUSES = ["requested", "signed-off",
  "declined", "used"] as const;
export const FINANCE_GRANT_STATUSES = ["proposed", "active", "declined",
  "revoked"] as const;
export const FINANCE_ACTIONS = ["prepare", "request", "sign-off", "decline",
  "post", "close", "revoke"] as const;

/** A journal series: one to four capital letters (for example GJ). */
export const SERIES_SHAPE = /^[A-Z]{1,4}$/;
/** "YYYY-MM". */
export const PERIOD_SHAPE = /^[0-9]{4}-(0[1-9]|1[0-2])$/;

export const JournalLineView = z.object({
  lineNo: z.number().int().min(1),
  accountCode: z.string().regex(/^[0-9]{4}$/),
  /** Debit and credit are non-negative; one of them is zero. */
  debit: LedgerMoney,
  credit: LedgerMoney,
  taxCode: z.string().nullable(),
  vatAmount: LedgerMoney.nullable(),
});
export type JournalLineView = z.infer<typeof JournalLineView>;

export const JournalView = z.object({
  id: z.string().uuid(),
  entityId: z.string().uuid(),
  series: z.string().regex(SERIES_SHAPE),
  number: z.number().int().min(1),
  entryDate: z.string(),
  postingDate: z.string(),
  /** Set when a late event was moved on: the month it belonged to. */
  originalPeriod: z.string().regex(PERIOD_SHAPE).nullable(),
  origin: z.enum(JOURNAL_ORIGINS),
  reversesId: z.string().uuid().nullable(),
  totalDebit: LedgerMoney,
  lineCount: z.number().int().min(2),
  hash: z.string().regex(/^[0-9a-f]{64}$/),
  lines: z.array(JournalLineView),
});
export type JournalView = z.infer<typeof JournalView>;

export const LedgerIntegrityResult = z.object({
  ok: z.boolean(),
  checked: z.number().int().min(0),
  firstBadSeq: z.number().int().min(1).nullable(),
});
export type LedgerIntegrityResult = z.infer<typeof LedgerIntegrityResult>;

export const LockExceptionView = z.object({
  id: z.string().uuid(),
  kind: z.enum(LOCK_EXCEPTION_KINDS),
  period: z.string().regex(PERIOD_SHAPE),
  subjectRef: z.string(),
  reason: z.string().min(1).max(500),
  expiresAt: z.string(),
  status: z.enum(LOCK_EXCEPTION_STATUSES),
});
export type LockExceptionView = z.infer<typeof LockExceptionView>;

export const FinanceGrantView = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  grant: FinanceGrant,
  status: z.enum(FINANCE_GRANT_STATUSES),
  expiresAt: z.string(),
});
export type FinanceGrantView = z.infer<typeof FinanceGrantView>;
