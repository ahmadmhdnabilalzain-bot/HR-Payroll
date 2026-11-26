import { z } from "zod";
import { Id, IsoDate, listOf, Money, text } from "../primitives";
import { Trn } from "../receipts";
import { VatTreatment } from "./categories";
import { Emirate } from "./profile";
import { EINVOICE_FIELD_NOTE, EINVOICE_PROVIDER_NOTE } from "./statements";

/** The only two field ids the FTA FAQ names (Ruling 24). */
export const KNOWN_EINVOICE_FIELDS = [
  { id: "IBT-030", meaning: "Seller legal registration identifier " +
    "(registrant ID)", source: "FTA e-invoicing FAQ" },
  { id: "BTAE-15", meaning: "Trade licence number, for branches",
    source: "FTA e-invoicing FAQ" },
] as const;

const Text = (min: number, max: number) => text(min, max);

/** Exchanged invoice dates: 2000 to 2100, a product bound. */
const EinvDate = IsoDate.refine((d) => d >= "2000-01-01" &&
  d <= "2100-12-31", "a date from 2000 to 2100");

export const EInvoiceAddress = z.object({
  line1: Text(1, 200),
  city: Text(1, 80),
  emirate: Emirate.nullable(),
  country: z.string().regex(/^[A-Z]{2}$/),
}).strict();

export const EInvoiceParty = z.object({
  name: Text(1, 200),
  trn: Trn.nullable(),
  tradeLicenceNumber: Text(1, 60).nullable(),
  address: EInvoiceAddress,
}).strict();
export type EInvoiceParty = z.infer<typeof EInvoiceParty>;

export const EInvoiceLine = z.object({
  description: Text(1, 300),
  quantity: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/),
  unitPrice: Money,
  net: Money,
  treatment: VatTreatment,
  vat: Money,
}).strict();
export type EInvoiceLine = z.infer<typeof EInvoiceLine>;

export const EInvoiceType = z.enum(["invoice", "credit-note"]);

const creditFields = {
  precedingInvoiceNumber: Text(1, 60).optional(),
  creditReason: Text(3, 300).optional(),
};

/** Currency is always AED (no field). Totals are computed. */
export const EInvoiceDraft = z.object({
  type: EInvoiceType,
  number: Text(1, 60),
  issueDate: EinvDate,
  transactionDate: EinvDate,
  buyer: EInvoiceParty,
  /** The profile holds no address; the seller's is given here. */
  supplierAddress: EInvoiceAddress,
  lines: z.array(EInvoiceLine).min(1).max(500),
  ...creditFields,
  categoryId: Id,
  emirate: Emirate.nullable(),
}).refine((d) => d.type !== "credit-note" ||
  d.precedingInvoiceNumber !== undefined, { message: "a credit note " +
  "names the preceding invoice", path: ["precedingInvoiceNumber"] })
  .refine((d) => d.type !== "credit-note" || d.creditReason !== undefined,
    { message: "a credit note gives a reason", path: ["creditReason"] });
export type EInvoiceDraft = z.infer<typeof EInvoiceDraft>;

export const EInvoiceTotals = z.object({ net: Money, vat: Money,
  gross: Money }).strict();

/** What the provider port sends and receives (never PINT AE XML). */
export const EInvoiceCanonical = z.object({
  type: EInvoiceType,
  number: Text(1, 60),
  issueDate: EinvDate,
  transactionDate: EinvDate,
  currency: z.literal("AED"),
  supplier: EInvoiceParty,
  buyer: EInvoiceParty,
  lines: z.array(EInvoiceLine).min(1).max(500),
  totals: EInvoiceTotals,
  precedingInvoiceNumber: Text(1, 60).nullable(),
  creditReason: Text(3, 300).nullable(),
}).strict();
export type EInvoiceCanonical = z.infer<typeof EInvoiceCanonical>;

export const EInvoiceStatus = z.enum(["draft", "accepted", "rejected",
  "failed", "received", "unreadable"]);
export const MatchStatus = z.enum(["unmatched", "suggested", "matched",
  "created"]);

const ProviderError = z.object({ code: z.string(), message: z.string() });

export const EInvoice = z.object({
  id: Id,
  direction: z.enum(["outbound", "inbound"]),
  type: EInvoiceType,
  number: z.string(),
  issueDate: EinvDate,
  transactionDate: EinvDate,
  supplier: EInvoiceParty,
  buyer: EInvoiceParty,
  lines: z.array(EInvoiceLine),
  totals: EInvoiceTotals,
  precedingInvoiceNumber: z.string().nullable(),
  creditReason: z.string().nullable(),
  status: EInvoiceStatus,
  revision: z.number().int().min(1),
  issueBy: IsoDate.nullable(),
  providerMessageId: z.string().nullable(),
  taxDataReported: z.boolean().nullable(),
  providerErrors: z.array(ProviderError),
  vatDocumentId: Id.nullable(),
  matchStatus: MatchStatus.nullable(),
  /** Received invoices: line checks (codes), shown, never applied. */
  lineProblems: z.array(z.string()),
  fieldNote: z.literal(EINVOICE_FIELD_NOTE),
  providerNote: z.literal(EINVOICE_PROVIDER_NOTE),
});
export type EInvoice = z.infer<typeof EInvoice>;

export const EInvoiceList = listOf(EInvoice);

export const EInvoiceQuery = z.object({
  direction: z.enum(["outbound", "inbound"]).optional(),
  status: EInvoiceStatus.optional(),
  matchStatus: MatchStatus.optional(),
});

export const SendHeaders = z.object({
  "idempotency-key": z.string().min(1).max(100).describe(
    "The same key replays the stored result, also after a failed send. " +
    "To try a failed send again, use a new Idempotency-Key: the " +
    "provider then gets the same revision key, so an invoice it already " +
    "took is not issued twice."),
});

/**
 * Why a sync did less than asked. PROVIDER_RESPONSE_INVALID: the
 * provider's list could not be read, so nothing was stored and the
 * cursor was kept (re-review N3). SYNC_STALLED: the cursor could not
 * move (more than asked for, a cursor that could not be stored, or a
 * full page of repeats), so later messages may wait (re-review N5).
 * PROVIDER_STATUS_INVALID: a status answer could not be read, so that
 * invoice's reporting state was left as it was (re-review N6).
 */
export const SyncProblem = z.enum(["PROVIDER_RESPONSE_INVALID",
  "SYNC_STALLED", "PROVIDER_STATUS_INVALID"]);
export type SyncProblem = z.infer<typeof SyncProblem>;

export const SyncResult = z.object({
  received: z.number().int().min(0),
  duplicates: z.number().int().min(0),
  unreadable: z.number().int().min(0),
  foreign: z.number().int().min(0),
  statusUpdates: z.number().int().min(0),
  problems: z.array(SyncProblem),
});
export type SyncResult = z.infer<typeof SyncResult>;
