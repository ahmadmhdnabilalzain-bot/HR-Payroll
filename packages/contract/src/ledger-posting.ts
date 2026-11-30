import { z } from "zod";
import {
  LedgerIntegrityResult,
  PERIOD_SHAPE,
  PeriodStatus,
  SERIES_SHAPE,
} from "./ledger-journal";
import { LedgerMoney } from "./ledger-money";
import { Id, IsoDate, Timestamp, listOf, text } from "./primitives";

/**
 * Wire types for the ledger routes (slice A1b, spec 3.3, 3.6, 3.11).
 * Every route names the entity; who may do what is a finance grant on
 * that entity, checked by the service, never a role.
 */
export const EntityQuery = z.object({ entityId: Id });
/** Rows per page of a ledger list (the page size when none is asked). */
export const LEDGER_PAGE_MAX = 200;
const PageLimit = z.coerce.number().int().min(1).max(LEDGER_PAGE_MAX)
  .optional();
/** `chain_seq` of the last journal of the page before. */
export const JOURNAL_CURSOR = /^[0-9]{1,18}$/;
/** The exception's `created_at` (microseconds, UTC), `|`, its id. */
export const EXCEPTION_CURSOR =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z\|[0-9a-f-]{36}$/;

export const JournalListQuery = z.object({
  entityId: Id,
  period: z.string().regex(PERIOD_SHAPE).optional(),
  limit: PageLimit,
  /** The `next` of the page before; journals come newest first. */
  after: z.string().regex(JOURNAL_CURSOR).optional(),
});
export const ExceptionListQuery = z.object({
  entityId: Id,
  limit: PageLimit,
  after: z.string().regex(EXCEPTION_CURSOR).optional(),
});

/**
 * A list that never hides rows: `truncated` is true when more exist
 * past this page, and `next` is then the `after` for the next call
 * (null on the last page). A caller that ignores both still knows it
 * did not see everything.
 */
function pageOf<T extends z.ZodType>(item: T) {
  return z.object({ items: z.array(item), truncated: z.boolean(),
    next: z.string().nullable() });
}

/** A line of a manual journal as a person writes it. */
export const ManualJournalLine = z.object({
  accountCode: z.string().regex(/^[0-9]{4}$/),
  debit: LedgerMoney,
  credit: LedgerMoney,
  departmentId: Id.nullable().optional(),
  taxCode: z.string().regex(/^[A-Z][A-Z0-9-]{0,7}$/).nullable().optional(),
});

export const ManualJournalContent = z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("entry"),
      entityId: Id,
      series: z.string().regex(SERIES_SHAPE),
      entryDate: IsoDate,
      sourceType: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
      sourceId: z.string().regex(/^[A-Za-z0-9._:-]{1,80}$/),
      memo: text(1, 500).nullable().optional(),
      lines: z.array(ManualJournalLine).min(2).max(200),
    }),
    z.object({
      kind: z.literal("reversal"),
      entityId: Id,
      journalId: Id,
      memo: text(1, 500).nullable().optional(),
    }),
  ]);
export type ManualJournalContent = z.infer<typeof ManualJournalContent>;

export const JournalDraftCreate = z.object({
  content: ManualJournalContent,
});

export const JournalDraftView = z.object({
  id: Id,
  entityId: Id,
  status: z.enum(["prepared", "signed-off", "declined", "posted"]),
  /** The approval that decides it (spine subject `journal`). */
  approvalId: Id.nullable(),
  journalId: Id.nullable(),
});
export type JournalDraftView = z.infer<typeof JournalDraftView>;

/**
 * A journal as a reader sees it. A journal with a line on a
 * pay-confidential account is `masked` unless the reader holds
 * view-pay-cost: its totals and amounts are then null.
 */
export const JournalLineRead = z.object({
  lineNo: z.number().int().min(1),
  accountCode: z.string().regex(/^[0-9]{4}$/),
  accountClass: z.string(),
  debit: LedgerMoney.nullable(),
  credit: LedgerMoney.nullable(),
  departmentId: Id.nullable(),
});

export const JournalRead = z.object({
  id: Id,
  entityId: Id,
  series: z.string().regex(SERIES_SHAPE),
  number: z.number().int().min(1),
  postingDate: IsoDate,
  originalPeriod: z.string().regex(PERIOD_SHAPE).nullable(),
  origin: z.enum(["system", "manual"]),
  ruleId: z.string().nullable(),
  ruleVersion: z.number().int().nullable(),
  reversesId: Id.nullable(),
  masked: z.boolean(),
  totalDebit: LedgerMoney.nullable(),
  lineCount: z.number().int().min(2),
  hash: z.string().regex(/^[0-9a-f]{64}$/),
  lines: z.array(JournalLineRead),
});
export type JournalRead = z.infer<typeof JournalRead>;
export const JournalReadList = pageOf(JournalRead);

export const PostedJournalResult = z.object({
  id: Id,
  series: z.string().regex(SERIES_SHAPE),
  number: z.number().int().min(1),
  postingDate: IsoDate,
  hash: z.string().regex(/^[0-9a-f]{64}$/),
});

export const PeriodRead = z.object({
  period: z.string().regex(PERIOD_SHAPE),
  status: PeriodStatus,
});
export const PeriodReadList = listOf(PeriodRead);

export const CloseRequestCreate = z.object({
  entityId: Id,
  period: z.string().regex(PERIOD_SHAPE),
  target: z.enum(["soft-closed", "closed"]),
});
export const CloseRequestView = z.object({
  id: Id,
  period: z.string().regex(PERIOD_SHAPE),
  target: z.enum(["soft-closed", "closed"]),
  status: z.enum(["requested", "approved", "declined", "cancelled"]),
  approvalId: Id.nullable(),
});

export const IntegrityReport = LedgerIntegrityResult.extend({
  /** Journals whose stamp differs from the database clock by > 5 min. */
  clockDriftCount: z.number().int().min(0),
});
export type IntegrityReport = z.infer<typeof IntegrityReport>;

export const AnchorResult = z.object({
  anchored: z.boolean(),
  date: IsoDate,
  chainSeq: z.number().int().min(0),
  headHash: z.string().regex(/^[0-9a-f]{64}$/),
});

export const PostingRunResult = z.object({
  posted: z.number().int().min(0),
  reposted: z.number().int().min(0),
  exceptions: z.array(z.object({
    eventId: Id,
    code: z.string(),
    detail: z.string(),
  })),
});

export const PostingExceptionRead = z.object({
  id: Id,
  eventId: Id,
  code: z.string(),
  detail: z.string(),
  status: z.enum(["open", "resolved"]),
  createdAt: Timestamp,
});
export const PostingExceptionList = pageOf(PostingExceptionRead);

export const PostingWorkerCreate = z.object({});
export const PostingWorkerView = z.object({ userId: Id });

export const RULE_TERMS = ["earnings.basic", "earnings.housing-transport",
  "earnings.other-allowances", "earnings.overtime", "earnings.other-pay",
  "employer.social", "net.file", "net.held", "social.security",
  "deduction.loan", "deduction.fine", "deduction.other",
  "settlement.gratuity", "settlement.leave", "settlement.net",
  "bill.net", "bill.vat", "bill.gross",
  // Slice E: provision releases at a settlement, the month-end
  // movements, the payroll accrual and the expense schedules.
  "provision.gratuity-held", "provision.leave-held",
  "settlement.gratuity-short", "settlement.gratuity-over",
  "settlement.leave-short", "settlement.leave-over",
  "accrual.gratuity-up", "accrual.gratuity-down",
  "accrual.leave-up", "accrual.leave-down",
  "accrual.actuarial-up", "accrual.actuarial-down", "accrual.payroll",
  "schedule.software", "schedule.medical-insurance",
  "schedule.vehicle-insurance", "schedule.government-fees",
  "schedule.professional-fees", "schedule.total",
  // The paid-file clearing steps (migration 2041).
  "release.owed", "release.cleared", "release.cash",
  // Other payments (LEDGER 24ba).
  "other.owed", "other.reimbursement",
  // What a person owes the company at origination (migration 2103).
  "origination.loan", "origination.advance", "origination.fine",
  "origination.cash"] as const;

/**
 * The events a rule may be proposed for: the engine's posting events
 * less the pay-run correction, which has no proposal route yet (an api
 * test pins both lists).
 */
export const RULE_EVENTS = ["pay-run", "final-settlement", "bill",
  "bill-credit-note", "accrual-run",
  "accrual-adjustment", "payroll-accrual", "prepayment-release",
  "expense-accrual", "salary-file-release", "statement-match",
  "other-payment", "other-payment-release",
  "staff-origination",
  "expense-claim", "expense-paid"] as const;

/** `coded` is a bill rule line: the account comes with the bill line. */
export const RuleLineWire = z.object({
  account: z.string().regex(/^([0-9]{4}|coded)$/),
  side: z.enum(["debit", "credit"]),
  term: z.enum(RULE_TERMS),
  dimension: z.enum(["department", "none", "coded"]),
});

export const RuleProposalCreate = z.object({
  entityId: Id,
  ruleId: z.string().regex(/^[a-z][a-z0-9-]{1,59}$/),
  event: z.enum(RULE_EVENTS),
  series: z.string().regex(SERIES_SHAPE),
  effectiveFrom: IsoDate,
  lines: z.array(RuleLineWire).min(2).max(40),
});

export const RuleVersionRead = z.object({
  ruleId: z.string(),
  version: z.number().int().min(1),
  event: z.string(),
  series: z.string(),
  effectiveFrom: IsoDate,
  status: z.enum(["proposed", "active", "declined"]),
  builtin: z.boolean(),
  lines: z.array(RuleLineWire),
});
export const RuleVersionList = listOf(RuleVersionRead);

export const RuleVersionParams = z.object({
  ruleId: z.string().regex(/^[a-z][a-z0-9-]{1,59}$/),
  version: z.coerce.number().int().min(1),
});
export const RuleDecisionQuery = EntityQuery;

export type JournalDraftCreate = z.infer<typeof JournalDraftCreate>;
export type RuleProposalCreate = z.infer<typeof RuleProposalCreate>;

export const RepostCreate = z.object({
  entityId: Id,
  sourceType: z.enum(["pay-run", "final-settlement"]),
  sourceId: z.string().regex(/^[A-Za-z0-9._:-]{1,80}$/),
});
export type RepostCreate = z.infer<typeof RepostCreate>;
export const RepostResult = z.object({
  revision: z.number().int().min(2),
  eventId: Id,
});
