import { z } from "zod";
import { Iban, Id, IsoDate, Money, SAFE_TEXT, Timestamp, listOf, text }
  from "./primitives";

/**
 * Wire types for payables (finance slice B, spec 3.4 and 3.15). A bill
 * is a proposal until a different person signs it off on the approval
 * spine; the posting run then books it. No payment moves money here: a
 * batch is a proposal and its file is not available. Every check lists
 * what disagrees and none says a document is valid; open items carry
 * their code, basis and reference.
 */

export const BillStatus = z.enum(["draft", "submitted", "signed-off",
  "declined", "booked", "reversed"]);
export type BillStatus = z.infer<typeof BillStatus>;

/** What each state is called on screen (sign off, book, decline). */
export const BILL_STATUS_WORDS: Readonly<Record<BillStatus, string>> = {
  draft: "Draft, being prepared",
  submitted: "Waiting for sign-off",
  "signed-off": "Signed off, waiting to be booked",
  declined: "Declined",
  booked: "Booked",
  reversed: "Reversed, no longer owed",
};

export const Bic = z.string().regex(/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/);

/** An AE IBAN, or the detail of a bank outside the UAE. */
export const BankDetail = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ae-iban"), iban: Iban }),
  z.object({ kind: z.literal("foreign"), bic: Bic,
    accountNumber: z.string().regex(/^[A-Za-z0-9 -]{4,34}$/),
    bankCountry: z.string().regex(/^[A-Z]{2}$/) }),
]);
export type BankDetail = z.infer<typeof BankDetail>;

const Trn = z.string().regex(/^[0-9]{15}$/);
const Country = z.string().regex(/^[A-Z]{2}$/);

export const SupplierCreate = z.object({
  entityId: Id,
  name: text(1, 200),
  nameAr: text(1, 200).nullable().optional(),
  kind: z.enum(["company", "sole-trader", "overseas"]),
  trn: Trn.nullable().optional(),
  country: Country.optional(),
  licenceNo: text(1, 60).nullable().optional(),
  licenceAuthority: text(1, 100).nullable().optional(),
  address: text(1, 400).nullable().optional(),
});

export const VerificationState = z.object({
  state: z.enum(["verified", "not-verified", "never-checked"]),
  method: z.enum(["portal-screenshot", "printout", "bank-letter", "other"])
    .nullable(),
  checkedAt: Timestamp.nullable(),
});

export const SupplierView = z.object({
  id: Id,
  entityId: Id,
  name: z.string(),
  nameAr: z.string().nullable(),
  kind: z.enum(["company", "sole-trader", "overseas"]),
  trn: z.string().nullable(),
  country: z.string(),
  licenceNo: z.string().nullable(),
  licenceAuthority: z.string().nullable(),
  address: z.string().nullable(),
  /** Only the kind and the end of the detail; never the whole. */
  bankKind: z.enum(["none", "ae-iban", "foreign"]),
  bankHint: z.string().nullable(),
  bankVersion: z.number().int().min(0),
  active: z.boolean(),
  verification: VerificationState,
});
export const SupplierList = listOf(SupplierView);

export const BankChangeCreate = z.object({
  /** Null takes the detail away. */
  bank: BankDetail.nullable(),
  reason: text(3, 300),
});
export const BankChangeView = z.object({
  id: Id,
  supplierId: Id,
  status: z.enum(["requested", "approved", "declined"]),
  /** The approval that decides it (spine subject `supplier-change`). */
  approvalId: Id,
});

export const VerificationCreate = z.object({
  outcome: z.enum(["verified", "not-verified"]),
  method: z.enum(["portal-screenshot", "printout", "bank-letter",
    "other"]),
  note: text(1, 300).nullable().optional(),
});
export const VerificationView = z.object({
  id: Id,
  outcome: z.enum(["verified", "not-verified"]),
  method: z.enum(["portal-screenshot", "printout", "bank-letter",
    "other"]),
  checkedAt: Timestamp,
});

export const TaxCodeWord = z.string().regex(/^[A-Z][A-Z0-9-]{0,7}$/);
export const BillTreatment = z.enum(["standard", "zero-rated", "exempt",
  "out-of-scope", "reverse-charge", "undetermined"]);

/** A line as a person writes it; the tax code is explicit (`UND`). */
export const BillLineWire = z.object({
  description: text(0, 300),
  quantity: z.string().regex(/^[0-9]{1,12}(\.[0-9]{1,6})?$/).nullable(),
  unitPrice: Money.nullable(),
  net: Money,
  vat: Money,
  accountCode: z.string().regex(/^[0-9]{4}$/).nullable(),
  taxCode: TaxCodeWord,
  treatment: BillTreatment,
});
export type BillLineWire = z.infer<typeof BillLineWire>;

export const BillFacts = z.object({
  taxInvoiceHeld: z.boolean().nullable(),
  paymentMethod: z.enum(["transfer", "cheque", "cash", "card", "other"])
    .nullable(),
  eInvoiceKept: z.boolean().nullable(),
  /** Where a suggested coding came from (history, never a model). */
  codingBasis: text(1, 200).nullable().optional(),
  /** Fields a reader could not read as amounts: fixed before submit. */
  unread: z.array(text(1, 60)).max(60).optional(),
});
export type BillFacts = z.infer<typeof BillFacts>;

export const BillContent = z.object({
  supplierId: Id,
  kind: z.enum(["bill", "credit-note"]),
  number: text(1, 80).nullable(),
  issueDate: IsoDate.nullable(),
  supplyDate: IsoDate.nullable(),
  dueDate: IsoDate.nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  exchangeRate: z.string().regex(/^[0-9]{1,6}(\.[0-9]{1,8})?$/)
    .nullable(),
  lines: z.array(BillLineWire).max(200),
  stated: z.object({ net: Money, vat: Money, gross: Money }),
  facts: BillFacts,
  poReference: text(1, 80).nullable(),
  precedingBillId: Id.nullable(),
});
export type BillContent = z.infer<typeof BillContent>;

export const BillCreate = BillContent.extend({ entityId: Id });
export const BillUpdate = BillContent.omit({ kind: true });

export const READING_FIELD_KEYS = ["supplier", "trn", "address", "number",
  "issueDate", "dueDate", "currency", "subtotal", "vat", "total", "iban",
  "po"] as const;
export type ReadingFieldKey = (typeof READING_FIELD_KEYS)[number];

/** A reader's output: untrusted text, checked again on arrival. */
export const ReadingField = z.object({
  value: z.string().max(500).regex(SAFE_TEXT),
  /**
   * 1 only for a transcription from an electronic invoice; a reader's
   * mark is an ordinal rank here and is also carried as `mark`.
   */
  confidence: z.number().min(0).max(1),
  mark: z.enum(["sure", "check", "unsure"]).optional(),
  source: z.enum(["xml", "text-layer", "ocr", "manual"]),
  page: z.number().int().min(1).max(500).nullable().optional(),
});
export const ReadingLine = z.object({
  description: z.string().max(300).regex(SAFE_TEXT),
  quantity: z.string().max(20).nullable(),
  unitPrice: z.string().max(20).nullable(),
  net: z.string().max(20),
  vat: z.string().max(20).nullable(),
});
export const DocumentReading = z.object({
  readerId: text(1, 60),
  readerKind: z.enum(["demo", "service"]),
  fileId: Id.nullable(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  fields: z.partialRecord(z.enum(READING_FIELD_KEYS), ReadingField),
  lines: z.array(ReadingLine).max(200),
});
export const BillFromReading = z.object({
  entityId: Id,
  /** Else the supplier is found by the TRN the reading carries. */
  supplierId: Id.nullable().optional(),
  reading: DocumentReading,
});
export const BillFromXml = z.object({
  entityId: Id,
  supplierId: Id.nullable().optional(),
  /** The received invoice, as text; kept as it came. */
  xml: z.string().min(10).max(900_000),
});

export const BillSubmit = z.object({
  /** Needed when the duplicate check found something. */
  overrideReason: text(3, 300).nullable().optional(),
});

export const BillFinding = z.object({
  code: z.string(),
  severity: z.enum(["error", "warning"]),
  path: z.string(),
});
export const OpenItem = z.object({
  code: z.string(),
  basis: z.string(),
  ref: z.string(),
});
export const DuplicateView = z.object({
  kind: z.enum(["same-file", "same-number", "near"]),
  of: Id,
});

export const BillView = z.object({
  id: Id,
  entityId: Id,
  supplierId: Id,
  supplierName: z.string(),
  kind: z.enum(["bill", "credit-note"]),
  status: BillStatus,
  statusWord: z.string(),
  source: z.enum(["manual", "reading", "xml"]),
  number: z.string().nullable(),
  issueDate: IsoDate.nullable(),
  supplyDate: IsoDate.nullable(),
  dueDate: IsoDate.nullable(),
  currency: z.string(),
  exchangeRate: z.string().nullable(),
  lines: z.array(BillLineWire),
  stated: z.object({ net: Money, vat: Money, gross: Money }),
  facts: BillFacts,
  poReference: z.string().nullable(),
  readId: Id.nullable(),
  precedingBillId: Id.nullable(),
  findings: z.array(BillFinding),
  unverified: z.array(OpenItem),
  duplicates: z.array(DuplicateView),
  dupOverridden: z.boolean(),
  /** `no-order-on-file` until purchase orders are built. */
  match: z.object({ status: z.string() }),
  supplierVerified: z.enum(["verified", "not-verified",
    "never-checked"]),
  approvalId: Id.nullable(),
  journalId: Id.nullable(),
  createdAt: Timestamp,
});
export const BillList = listOf(BillView);

export const PaymentBatchCreate = z.object({
  entityId: Id,
  billIds: z.array(Id).min(1).max(200),
});
export const PaymentBatchView = z.object({
  id: Id,
  entityId: Id,
  status: z.enum(["proposed", "signed-off", "declined"]),
  total: Money,
  items: z.array(z.object({ billId: Id, supplierId: Id,
    supplierName: z.string(), amount: Money, live: z.boolean() })),
  approvalId: Id.nullable(),
  /** The null exporter: no bank format is sourced, so no file. */
  file: z.object({ available: z.literal(false), reason: z.string() }),
  note: z.string(),
});
export const PaymentBatchList = listOf(PaymentBatchView);
