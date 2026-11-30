import { z } from "zod";
import { LedgerMoney } from "./ledger-money";
import { Id, IsoDate, Money, Timestamp, text } from "./primitives";

/**
 * Payables gaps (LEDGER 24aa cuts): the ageing report, the supplier
 * threshold test and its settings, per-field review marks on a bill,
 * and the e-invoicing readiness switch (slice F storage). Nothing here
 * says a document is valid or that any authority accepted anything.
 */

/** Days past the due date, as the report cuts them. */
export const AGEING_BUCKETS = ["not-due", "1-30", "31-60", "61-90",
  "over-90", "no-due-date"] as const;
export const AgeingBucketKey = z.enum(AGEING_BUCKETS);
export type AgeingBucketKey = z.infer<typeof AgeingBucketKey>;

export const AgeingQuery = z.object({ entityId: Id, asOf: IsoDate });

const AgeingAmounts = z.array(z.object({ bucket: AgeingBucketKey,
  amount: LedgerMoney, bills: z.number().int().min(0) }));

/**
 * Open bills by days past due, per supplier. The amounts are the
 * stored gross totals summed (a credit note is negative); nothing is
 * recomputed from lines. Booked bills only: a payment proposal moves no
 * money, so it does not reduce what is owed.
 */
export const PayablesAgeingView = z.object({
  entityId: Id,
  asOf: IsoDate,
  currency: z.literal("AED"),
  basis: z.string(),
  rows: z.array(z.object({
    supplierId: Id,
    supplierName: z.string(),
    buckets: AgeingAmounts,
    total: LedgerMoney,
  })),
  totals: AgeingAmounts,
  total: LedgerMoney,
});

export const ThresholdSettingsSet = z.object({
  entityId: Id,
  /** Months of the rolling window; null leaves the test not computed. */
  windowMonths: z.number().int().min(1).max(60).nullable(),
  /** A supplier total above this needs a bank letter on file. */
  bankLetter: Money.nullable(),
  /** A supplier total above this loses the small-invoice exception. */
  highTotal: Money.nullable(),
  /** A bill below this has the exception, unless the total is high. */
  smallInvoice: Money.nullable(),
});
export const ThresholdSettingsView = z.object({
  entityId: Id,
  windowMonths: z.number().int().nullable(),
  bankLetter: Money.nullable(),
  highTotal: Money.nullable(),
  smallInvoice: Money.nullable(),
  version: z.number().int().min(0),
  updatedAt: Timestamp.nullable(),
});

export const ThresholdTestQuery = z.object({ entityId: Id, asOf: IsoDate });
export const THRESHOLD_FLAGS = ["bank-letter-needed", "high-total",
  "not-computed"] as const;
export const ThresholdTestView = z.object({
  entityId: Id,
  asOf: IsoDate,
  /** False until the window and the bank-letter figure are entered. */
  computed: z.boolean(),
  reason: z.string().nullable(),
  settings: ThresholdSettingsView,
  rows: z.array(z.object({
    supplierId: Id,
    supplierName: z.string(),
    total: LedgerMoney,
    bills: z.number().int().min(0),
    bankLetterOnFile: z.boolean(),
    flags: z.array(z.enum(THRESHOLD_FLAGS)),
  })),
  note: z.string(),
});

export const REVIEW_FIELD_KEYS = ["supplier", "trn", "address", "number",
  "issueDate", "dueDate", "currency", "subtotal", "vat", "total", "iban",
  "po", "lines"] as const;
export const ReviewFieldKey = z.enum(REVIEW_FIELD_KEYS);
export const ReviewOutcome = z.enum(["confirmed", "needs-fix"]);

export const FieldReviewSet = z.object({
  fieldKey: ReviewFieldKey,
  outcome: ReviewOutcome,
  note: text(1, 300).nullable().optional(),
});
export const FieldReviewMark = z.object({
  fieldKey: ReviewFieldKey,
  outcome: ReviewOutcome,
  note: z.string().nullable(),
  reviewedBy: Id,
  reviewedAt: Timestamp,
});
export const FieldReviewList = z.object({
  billId: Id,
  /** The latest mark of each field that has one. */
  items: z.array(FieldReviewMark),
  /** Fields a reader or person marked that no one has confirmed yet. */
  unconfirmed: z.array(ReviewFieldKey),
});

export const EinvoiceScope = z.enum(["unset", "in", "out"]);
export const EinvoiceReadinessSet = z.object({
  entityId: Id,
  scope: EinvoiceScope,
  /** Annual revenue a person entered, or null when not entered. */
  revenue: Money.nullable(),
  providerAppointedOn: IsoDate.nullable(),
  note: text(1, 300).nullable().optional(),
});
export const EinvoiceReadinessView = z.object({
  entityId: Id,
  scope: EinvoiceScope,
  revenue: Money.nullable(),
  providerAppointedOn: IsoDate.nullable(),
  note: z.string().nullable(),
  version: z.number().int().min(0),
  updatedAt: Timestamp.nullable(),
  /** The engine's scope flag; the dates are not compared with today. */
  flag: z.object({
    status: z.literal("flag-only"),
    label: z.string(),
    band: z.string(),
    appointBy: IsoDate.nullable(),
    goLive: IsoDate.nullable(),
    asOf: IsoDate,
  }),
  statement: z.string(),
});

/** UAE IBANs are 23 characters (ISO 13616 country length for AE). */
export const AE_IBAN_LENGTH = 23;
