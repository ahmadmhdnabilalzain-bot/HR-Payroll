import { z } from "zod";
import { PERIOD_SHAPE } from "./ledger-journal";
import { LedgerMoney } from "./ledger-money";
import { Id, IsoDate, Timestamp } from "./primitives";

/**
 * Wire types for the finance reports (slice D, spec 3.13). Read only.
 * An amount is `LedgerMoney` or `null`: null means the reader lacks
 * `view-pay-cost` and the figure holds a pay-confidential line, so it
 * is withheld, and so is every total that contains it (spec 3.9). A
 * reader never gets a figure by subtraction: the totals are null too.
 *
 * Signed figures: a trial balance carries debit minus credit (debit
 * positive); a statement row carries the account's natural side, so a
 * contra account is negative inside its section.
 */
const AMOUNT = LedgerMoney.nullable();
const CODE = z.string().regex(/^[0-9]{4}$/);
const BUSINESS_LINE = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);

export const REPORT_IDS = ["trial-balance", "general-ledger",
  "by-dimension", "profit-and-loss", "balance-sheet", "cash",
  "close-checklist"] as const;
export const ReportId = z.enum(REPORT_IDS);
export type ReportId = z.infer<typeof ReportId>;

export const REPORT_FORMATS = ["json", "csv"] as const;
export const ReportFormatQuery = z.enum(REPORT_FORMATS);

export const REPORT_DIMENSIONS = ["department", "project",
  "business-line"] as const;
export const ReportDimension = z.enum(REPORT_DIMENSIONS);
export type ReportDimension = z.infer<typeof ReportDimension>;

const dims = {
  departmentId: Id.optional(),
  projectId: Id.optional(),
  businessLine: BUSINESS_LINE.optional(),
};
const range = { from: IsoDate.optional(), to: IsoDate.optional() };

export const TrialBalanceQuery = z.object({ entityId: Id, ...range,
  ...dims, format: ReportFormatQuery.optional() });
export const GeneralLedgerQuery = z.object({ entityId: Id,
  accountCode: CODE, ...range, ...dims,
  /** The `next` of the page before. */
  after: z.string().regex(/^[0-9-]{10}\|[0-9]{1,18}\|[0-9]{1,6}$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
  format: ReportFormatQuery.optional() });
export const DimensionQuery = z.object({ entityId: Id, ...range,
  dimension: ReportDimension,
  /** One account; without it, every income and expense account. */
  accountCode: CODE.optional(), format: ReportFormatQuery.optional() });
export const ProfitAndLossQuery = z.object({ entityId: Id, ...range,
  ...dims, format: ReportFormatQuery.optional() });
export const BalanceSheetQuery = z.object({ entityId: Id,
  asOf: IsoDate.optional(), format: ReportFormatQuery.optional() });
export const CashQuery = z.object({ entityId: Id, ...range,
  /** Comma-separated codes; default the standard cash accounts. */
  accounts: z.string().regex(/^[0-9]{4}(,[0-9]{4}){0,19}$/).optional(),
  format: ReportFormatQuery.optional() });
export const CloseChecklistQuery = z.object({ entityId: Id,
  period: z.string().regex(PERIOD_SHAPE),
  format: ReportFormatQuery.optional() });

/** One query for the document route: the union of the above. */
export const ReportDocumentQuery = z.object({ entityId: Id, ...range,
  ...dims, accountCode: CODE.optional(), asOf: IsoDate.optional(),
  dimension: ReportDimension.optional(),
  accounts: CashQuery.shape.accounts, period: CloseChecklistQuery.shape
    .period.optional() });
export const ReportDocumentParams = z.object({ report: ReportId });

/** The ledger head the figures are read at (the footer, spec 3.13). */
export const ReportSnapshot = z.object({
  chainSeq: z.number().int().min(0),
  headHash: z.string().regex(/^[0-9a-f]{64}$/),
  readAt: Timestamp,
});
export type ReportSnapshot = z.infer<typeof ReportSnapshot>;

const ACCOUNT_TYPE = z.enum(["asset", "liability", "equity", "income",
  "expense"]);
const ACCOUNT_CLASS = z.enum(["normal", "pay-confidential", "tax",
  "clearing"]);

const AccountLabel = {
  /** Null: the one staff-cost row a reader without the grant sees. */
  accountCode: CODE.nullable(),
  name: z.string(),
  nameAr: z.string(),
  type: ACCOUNT_TYPE.nullable(),
  accountClass: ACCOUNT_CLASS,
  masked: z.boolean(),
};

const Scope = {
  entityId: Id,
  mode: z.enum(["sub-ledger", "books"]),
  snapshot: ReportSnapshot,
};

export const TrialBalanceRow = z.object({ ...AccountLabel,
  opening: AMOUNT, debit: AMOUNT, credit: AMOUNT, closing: AMOUNT,
  wrongSide: z.boolean().nullable() });
export const TrialBalance = z.object({ ...Scope,
  from: IsoDate.nullable(), to: IsoDate,
  rows: z.array(TrialBalanceRow),
  totals: z.object({ opening: AMOUNT, debit: AMOUNT, credit: AMOUNT,
    closing: AMOUNT }),
  /** Debits equal credits over every line, whatever the reader sees. */
  balanced: z.boolean() });
export type TrialBalance = z.infer<typeof TrialBalance>;

export const GeneralLedgerLine = z.object({
  journalId: Id,
  series: z.string(),
  number: z.number().int().min(1),
  lineNo: z.number().int().min(1),
  postingDate: IsoDate,
  sourceType: z.string(),
  sourceId: z.string(),
  debit: AMOUNT,
  credit: AMOUNT,
  /** The account's running balance, debit minus credit. */
  balance: AMOUNT,
  departmentId: Id.nullable(),
  projectId: Id.nullable(),
  businessLine: z.string().nullable(),
  taxCode: z.string().nullable(),
  masked: z.boolean(),
});
export const GeneralLedger = z.object({ ...Scope,
  account: z.object({ code: CODE, name: z.string(), nameAr: z.string(),
    type: ACCOUNT_TYPE, accountClass: ACCOUNT_CLASS }),
  from: IsoDate.nullable(), to: IsoDate,
  opening: AMOUNT, closing: AMOUNT,
  lines: z.array(GeneralLedgerLine),
  /** Pass as `after` for the next page; null on the last. */
  next: z.string().nullable() });
export type GeneralLedger = z.infer<typeof GeneralLedger>;

export const DimensionRow = z.object({
  /** Department id, project id or business-line code; null: none. */
  key: z.string().nullable(),
  label: z.string().nullable(),
  debit: AMOUNT, credit: AMOUNT,
  /** Debit minus credit. */
  net: AMOUNT, masked: z.boolean() });
export const DimensionReport = z.object({ ...Scope,
  dimension: ReportDimension,
  accountCode: CODE.nullable(),
  from: IsoDate.nullable(), to: IsoDate,
  rows: z.array(DimensionRow),
  totals: z.object({ debit: AMOUNT, credit: AMOUNT, net: AMOUNT }) });

const StatementRow = z.object({ ...AccountLabel, amount: AMOUNT,
  wrongSide: z.boolean().nullable() });
const StatementSection = z.object({ rows: z.array(StatementRow),
  total: AMOUNT });
export const ProfitAndLoss = z.object({ ...Scope,
  from: IsoDate.nullable(), to: IsoDate,
  income: StatementSection, expenses: StatementSection,
  /** Income minus expenses. */
  result: AMOUNT });
export const BalanceSheet = z.object({ ...Scope, asOf: IsoDate,
  /**
   * `ledger-position`: the books of the entity as this ledger holds
   * them. In sub-ledger mode the client's own general ledger is the
   * book of record (spec 3.9), so this is not a statutory statement.
   */
  basis: z.literal("ledger-position"),
  assets: StatementSection, liabilities: StatementSection,
  equity: StatementSection,
  /** Income minus expenses to the date; nothing books a closing entry. */
  resultToDate: AMOUNT,
  liabilitiesAndEquity: AMOUNT,
  balanced: z.boolean() });

export const CashRow = z.object({ ...AccountLabel, opening: AMOUNT,
  inflow: AMOUNT, outflow: AMOUNT, closing: AMOUNT });
export const CashView = z.object({ ...Scope,
  from: IsoDate.nullable(), to: IsoDate,
  accounts: z.array(CashRow),
  months: z.array(z.object({ period: z.string().regex(PERIOD_SHAPE),
    inflow: AMOUNT, outflow: AMOUNT, net: AMOUNT })),
  totals: z.object({ opening: AMOUNT, inflow: AMOUNT, outflow: AMOUNT,
    closing: AMOUNT }) });

export const CHECK_STATUS_VALUES = ["ok", "attention", "unavailable",
  "not-applicable"] as const;
export const CHECK_ID_VALUES = ["unposted-events", "posting-exceptions",
  "waiting-drafts", "waiting-closes", "lock-exceptions",
  "clearing-wrong-side", "statement-lines", "vat-period",
  "month-end-journals", "provision-tie-out"] as const;
export const VAT_STATE_VALUES = ["not-applicable", "no-vat-lines",
  "needs-input", "awaiting-fta-entry", "proposal-complete"] as const;

export const CloseChecklist = z.object({ ...Scope,
  period: z.string().regex(PERIOD_SHAPE),
  periodStatus: z.enum(["open", "soft-closed", "closed"]),
  items: z.array(z.object({
    id: z.enum(CHECK_ID_VALUES),
    status: z.enum(CHECK_STATUS_VALUES),
    count: z.number().int().min(0).nullable(),
    detail: z.string().nullable(),
    blocks: z.boolean() })),
  vat: z.object({
    status: z.enum(VAT_STATE_VALUES),
    lineCount: z.number().int().min(0),
    undeterminedCount: z.number().int().min(0),
    problems: z.array(z.object({ code: z.string(),
      count: z.number().int().min(1) })),
    /** Open items of the VAT engine (a proposal, never a filing). */
    unverified: z.array(z.string()) }) });

/** A money cell: a non-negative amount, or null when withheld. */
export const ReportCell = z.union([z.string(), z.number().int(),
  z.object({ amount: LedgerMoney.nullable() })]);
const Table = z.object({ columns: z.array(z.string()),
  rows: z.array(z.array(ReportCell)),
  align: z.array(z.enum(["start", "end"])).optional(),
  total: z.array(ReportCell).optional() });
/**
 * A letterhead-ready document: the data the web's PDF and Excel
 * writers lay out (the shape of its `PdfDoc`). No money cell holds a
 * minus sign; a signed figure is split into debit and credit columns.
 * The writer shows "Hidden" for a null amount.
 */
export const ReportDocument = z.object({
  kind: z.enum(["report", "statement", "list"]),
  title: z.string(), titleAr: z.string(), subtitle: z.string(),
  meta: z.array(z.tuple([z.string(), ReportCell])),
  sections: z.array(z.object({
    heading: z.string().optional(),
    paragraphs: z.array(z.string()).optional(),
    table: Table.optional(),
    kvs: z.array(z.tuple([z.string(), ReportCell])).optional() })),
  landscape: z.boolean(),
  /** Always true: the file goes on the company's letterhead. */
  letterhead: z.literal(true),
});
export type ReportDocument = z.infer<typeof ReportDocument>;
