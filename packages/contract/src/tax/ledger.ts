import { z } from "zod";
import {
  Id,
  IsoDate,
  listOf,
  Money,
  text,
  Timestamp,
} from "../primitives";
import { Trn } from "../receipts";
import { VatTreatment } from "./categories";
import { Emirate } from "./profile";
import { TRN_FORMAT_NOTE } from "./statements";

export const VatDocumentKind = z.enum(["tax-invoice",
  "simplified-invoice", "credit-note"]);
export type VatDocumentKind = z.infer<typeof VatDocumentKind>;

export const VatDocumentSource = z.enum(["manual", "expense-claim",
  "einvoice-sent", "einvoice-received"]);
export type VatDocumentSource = z.infer<typeof VatDocumentSource>;

const Text = (min: number, max: number) => text(min, max);

const fields = {
  direction: z.enum(["sale", "purchase"]),
  kind: VatDocumentKind,
  documentNumber: Text(1, 60),
  issueDate: IsoDate,
  /** Defaults to the issue date (Ruling 10). */
  taxDate: IsoDate.optional(),
  counterpartyName: Text(1, 200),
  counterpartyTrn: Trn.nullable(),
  categoryId: Id,
  emirate: Emirate.nullable(),
  net: Money,
  vat: Money,
  /** The company's own figure; null = not decided. Purchases only. */
  claimedVat: Money.nullable(),
  originalDocumentNumber: Text(1, 60).optional(),
  creditReason: Text(3, 300).optional(),
  correctsPeriodStart: IsoDate.optional(),
  originalCurrency: z.string().regex(/^[A-Z]{3}$/).optional(),
  exchangeRate: z.string().regex(/^\d{1,6}(\.\d{1,6})?$/).optional(),
  description: text(0, 300).optional(),
};

const cents = (m: string) => BigInt(m.replace(".", ""));

type Opt<T> = T | undefined;
type Shape = { kind?: Opt<string>; direction?: Opt<string>;
  claimedVat?: Opt<string | null>; vat?: Opt<string>;
  originalDocumentNumber?: Opt<string>; creditReason?: Opt<string> };

/** Cross-field rules, shared by the input and the merged update. */
export function documentIssues(d: Shape): { path: string;
  message: string }[] {
  const out: { path: string; message: string }[] = [];
  if (d.kind === "credit-note") {
    if (d.originalDocumentNumber === undefined) out.push({ path:
      "originalDocumentNumber", message: "a credit note names the " +
      "original document" });
    if (d.creditReason === undefined) out.push({ path: "creditReason",
      message: "a credit note gives a reason" });
  }
  const claimed = d.claimedVat ?? null;
  if (claimed !== null && d.direction === "sale") out.push({ path:
    "claimedVat", message: "claimed VAT is for purchases only" });
  if (claimed !== null && d.vat !== undefined &&
    cents(claimed) > cents(d.vat)) out.push({ path: "claimedVat",
    message: "claimed VAT is at most the document VAT" });
  return out;
}

export const VatDocumentBase = z.object(fields);

export const VatDocumentInput = VatDocumentBase.superRefine((d, ctx) => {
  for (const i of documentIssues(d)) {
    ctx.addIssue({ code: "custom", path: [i.path], message: i.message });
  }
});
export type VatDocumentInput = z.infer<typeof VatDocumentInput>;

/** Any input field; the merged document is checked as on create. */
export const VatDocumentUpdate = VatDocumentBase.partial();
export type VatDocumentUpdate = z.infer<typeof VatDocumentUpdate>;

export const DocumentFindingCode = z.enum(["VAT_NOT_AT_STANDARD_RATE",
  "VAT_WITHOUT_TRN", "COUNTERPARTY_TRN_IS_OWN", "FOREIGN_CURRENCY",
  "SOURCE_NO_LONGER_APPROVED", "SIMPLIFIED_INVOICE",
  "BEFORE_FIRST_PERIOD"]);

export const DocumentFinding = z.object({
  code: DocumentFindingCode,
  severity: z.literal("warning"),
  message: z.string(),
});
export type DocumentFinding = z.infer<typeof DocumentFinding>;

export const VatDocument = z.object({
  ...fields,
  id: Id,
  taxDate: IsoDate,
  originalDocumentNumber: z.string().nullable(),
  creditReason: z.string().nullable(),
  correctsPeriodStart: IsoDate.nullable(),
  originalCurrency: z.string().nullable(),
  exchangeRate: z.string().nullable(),
  description: z.string().nullable(),
  treatment: VatTreatment,
  source: VatDocumentSource,
  sourceRef: z.string().nullable(),
  status: z.enum(["active", "voided"]),
  findings: z.array(DocumentFinding),
  counterpartyTin: z.string().nullable(),
  createdAt: Timestamp,
  voidNote: z.string().nullable(),
});
export type VatDocument = z.infer<typeof VatDocument>;

export const VatDocumentList = listOf(VatDocument);

export const VatDocumentVoid = z.object({ note: Text(3, 300) });

export const VatDocumentQuery = z.object({
  direction: z.enum(["sale", "purchase"]).optional(),
  from: IsoDate.optional(),
  to: IsoDate.optional(),
  status: z.enum(["active", "voided"]).optional(),
  source: VatDocumentSource.optional(),
  claimedVat: z.enum(["decided", "undecided"]).optional(),
});

const DAY_MS = 86_400_000;

export const ExpenseImportRequest = z.object({
  from: IsoDate,
  to: IsoDate,
}).refine((r) => r.from <= r.to &&
  (Date.parse(r.to) - Date.parse(r.from)) / DAY_MS <= 366,
{ message: "from before to, at most 366 days", path: ["to"] });

export const ImportSkipReason = z.enum(["category-not-mapped",
  "period-filed", "document-number-taken", "document-invalid"]);

export const ExpenseImportResult = z.object({
  created: z.number().int().min(0),
  existing: z.number().int().min(0),
  skipped: z.array(z.object({ claimId: Id, itemId: Id,
    reason: ImportSkipReason })),
  flagged: z.number().int().min(0),
});
export type ExpenseImportResult = z.infer<typeof ExpenseImportResult>;

export const TrnCheckRequest = z.object({ trn: z.string().min(1).max(40) });

export const TrnCheck = z.object({
  valid: z.boolean(),
  problems: z.array(z.literal("NOT_15_DIGITS")),
  tin: z.string().nullable(),
  participantId: z.object({ scheme: z.string(), id: z.string() })
    .nullable(),
  note: z.literal(TRN_FORMAT_NOTE),
});
export type TrnCheck = z.infer<typeof TrnCheck>;
