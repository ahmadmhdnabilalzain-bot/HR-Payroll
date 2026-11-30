import { z } from "zod";
import { Id, IsoDate, listOf, Money, text, Timestamp } from "./primitives";

/**
 * The PRO share portal (LEDGER 24ae item 7, 24df). A request to an
 * outside PRO (a government-paper agent) is a case with its own
 * reference (PRO-0001). HR shares it by a link that carries a random
 * token; the PRO answers from that link only: a quotation with the
 * promised days, later an invoice. The PRO's view (`ProPortalCase`)
 * has the case's own fields and nothing else: no pay, no bank account,
 * no other person's data, no payment. HR's view adds the match of the
 * invoice against the quotation and the payment.
 */
export const PRO_PAPER_KINDS = ["labour-card", "insurance", "visa",
  "emirates-id", "passport", "licence", "other"] as const;
export const ProPaperKind = z.enum(PRO_PAPER_KINDS);
export const ProCaseState = z.enum(["requested", "quoted", "invoiced",
  "closed"]);
/** What looks wrong on an invoice (HR sees it, the PRO does not). */
export const ProFlag = z.enum(["different-total", "duplicate-invoice",
  "different-from-payment"]);
export type ProFlag = z.infer<typeof ProFlag>;
export const ProLinkScope = z.enum(["request", "invoice"]);
export const ProPayMethod = z.enum(["transfer", "cheque"]);

/** `prl_` and 32 random bytes in base64url (43 characters). */
export const PRO_TOKEN_PATTERN = /^prl_[A-Za-z0-9_-]{43}$/;
export const ProToken = z.string().regex(PRO_TOKEN_PATTERN);

/** A positive amount: "0.00" is not a quotation or an invoice. */
const Amount = Money.refine((m) => m !== "0.00",
  { message: "the amount must be above zero" });

export const ProCaseParams = z.object({ id: Id });
export const ProLinkParams = z.object({ id: Id });
export const ProTokenParams = z.object({ token: ProToken });

export const ProCaseCreate = z.strictObject({
  paperKind: ProPaperKind,
  requestType: text(2, 120),
  holderName: text(1, 120).optional(),
  request: text(0, 1000).optional(),
  neededBy: IsoDate.optional(),
  /** Days the first link stays open (default 14). */
  linkExpiresInDays: z.number().int().min(1).max(90).optional(),
});
export type ProCaseCreate = z.infer<typeof ProCaseCreate>;

export const ProLinkCreate = z.strictObject({
  scope: ProLinkScope,
  expiresInDays: z.number().int().min(1).max(90).optional(),
});
export type ProLinkCreate = z.infer<typeof ProLinkCreate>;

export const ProPaymentRecord = z.strictObject({
  total: Amount,
  paidOn: IsoDate,
  method: ProPayMethod,
});
export type ProPaymentRecord = z.infer<typeof ProPaymentRecord>;

export const ProQuotationSubmit = z.strictObject({
  total: Amount,
  /** Days the PRO promises the work will take. */
  days: z.number().int().min(1).max(365),
  note: text(0, 1000).optional(),
});
export type ProQuotationSubmit = z.infer<typeof ProQuotationSubmit>;

export const ProInvoiceSubmit = z.strictObject({
  number: text(1, 60),
  total: Amount,
  note: text(0, 1000).optional(),
});
export type ProInvoiceSubmit = z.infer<typeof ProInvoiceSubmit>;

export const ProCaseView = z.object({
  id: Id,
  seq: z.number().int().min(1),
  ref: z.string().regex(/^PRO-\d{4,}$/),
  paperKind: ProPaperKind,
  requestType: z.string(),
  holderName: z.string().nullable(),
  request: z.string(),
  neededBy: IsoDate.nullable(),
  state: ProCaseState,
  raisedBy: Id,
  raisedAt: Timestamp,
  payment: z.object({ total: Money, paidOn: IsoDate,
    method: ProPayMethod }).nullable(),
  closedAt: Timestamp.nullable(),
});
export type ProCaseView = z.infer<typeof ProCaseView>;

export const ProLinkView = z.object({
  id: Id,
  caseId: Id,
  scope: ProLinkScope,
  status: z.enum(["active", "expired", "revoked"]),
  createdAt: Timestamp,
  expiresAt: Timestamp,
  revokedAt: Timestamp.nullable(),
  opened: z.number().int().min(0),
  lastOpenedAt: Timestamp.nullable(),
});
export type ProLinkView = z.infer<typeof ProLinkView>;

export const ProSubmissionView = z.object({
  id: Id,
  kind: z.enum(["quotation", "invoice"]),
  total: Money,
  days: z.number().int().nullable(),
  reference: z.string().nullable(),
  note: z.string(),
  flags: z.array(ProFlag),
  submittedAt: Timestamp,
});
export type ProSubmissionView = z.infer<typeof ProSubmissionView>;

export const ProMatch = z.object({
  quotationTotal: Money.nullable(),
  invoiceTotal: Money.nullable(),
  paidTotal: Money.nullable(),
  flags: z.array(ProFlag),
});

export const ProCaseList = listOf(ProCaseView);

export const ProCaseDetail = z.object({
  case: ProCaseView,
  links: z.array(ProLinkView),
  submissions: z.array(ProSubmissionView),
  match: ProMatch,
});

/** The only time a token is shown: it is stored as a hash. */
export const ProCaseCreated = z.object({
  case: ProCaseView,
  link: ProLinkView,
  token: ProToken,
});

export const ProLinkIssued = z.object({
  link: ProLinkView,
  token: ProToken,
});

const PortalSubmission = z.object({
  total: Money,
  days: z.number().int().nullable(),
  reference: z.string().nullable(),
  note: z.string(),
  submittedAt: Timestamp,
});

/** What the PRO sees: the case's own fields and the PRO's own answers. */
export const ProPortalCase = z.object({
  ref: z.string().regex(/^PRO-\d{4,}$/),
  paperKind: ProPaperKind,
  requestType: z.string(),
  holderName: z.string().nullable(),
  request: z.string(),
  neededBy: IsoDate.nullable(),
  state: ProCaseState,
  scope: ProLinkScope,
  linkExpiresAt: Timestamp,
  /** What this link lets the PRO send now; null when nothing. */
  canSubmit: z.enum(["quotation", "invoice"]).nullable(),
  quotation: PortalSubmission.nullable(),
  invoice: PortalSubmission.nullable(),
});

export const ProPortalReceipt = z.object({
  ref: z.string().regex(/^PRO-\d{4,}$/),
  kind: z.enum(["quotation", "invoice"]),
  receivedAt: Timestamp,
});

export type ProPortalCase = z.infer<typeof ProPortalCase>;
export type ProCaseDetail = z.infer<typeof ProCaseDetail>;
