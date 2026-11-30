import { z } from "zod";
import { ProviderState } from "./channel-settings";
import { Id, IsoDate, listOf, Timestamp } from "./primitives";
import { ReceiptContentType } from "./receipts";

export const INBOUND_PROCESSING_NOTE = "Forwarded emails pass through " +
  "the email provider set up for this service before they reach this " +
  "system. Where that provider stores mail was not verified. Turn this " +
  "on only if your company accepts that.";

/** An exact address, or `@domain` (that domain only, no subdomains). */
export const AllowEntry = z.string().max(254).regex(
  /^([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|@[a-z0-9.-]+\.[a-z]{2,})$/);

export const InboundSettingsBody = z.object({
  enabled: z.boolean(),
  allowlist: z.array(AllowEntry).max(200)
    .refine((l) => new Set(l).size === l.length, "entries must be unique"),
  acknowledgedProcessing: z.boolean(),
}).refine((b) => !b.enabled || b.acknowledgedProcessing,
  { path: ["acknowledgedProcessing"],
    message: "acknowledge the processing note first" });
export type InboundSettingsBody = z.infer<typeof InboundSettingsBody>;

export const InboundSettings = z.object({
  enabled: z.boolean(),
  allowlist: z.array(z.string()),
  acknowledgedProcessing: z.boolean(),
  version: z.number().int().min(0),
  address: z.string().nullable(),
  provider: ProviderState,
  note: z.literal(INBOUND_PROCESSING_NOTE),
});
export type InboundSettings = z.infer<typeof InboundSettings>;

export const InboundSettingsUpdate = z.object({
  enabled: z.boolean(),
  allowlist: z.array(AllowEntry).max(200),
  acknowledgedProcessing: z.boolean(),
  expectedVersion: z.number().int().min(0),
}).refine((b) => new Set(b.allowlist).size === b.allowlist.length,
  { path: ["allowlist"], message: "entries must be unique" })
  .refine((b) => !b.enabled || b.acknowledgedProcessing,
    { path: ["acknowledgedProcessing"],
      message: "acknowledge the processing note first" });
export type InboundSettingsUpdate = z.infer<typeof InboundSettingsUpdate>;

export const AuthVerdict = z.enum(["pass", "fail", "softfail", "neutral",
  "none", "unknown"]);
export const SenderAuth = z.object({ spf: AuthVerdict, dkim: AuthVerdict,
  dmarc: AuthVerdict });
export type SenderAuth = z.infer<typeof SenderAuth>;

export const InboundStatus = z.enum(["received", "accepted", "dismissed",
  "rejected"]);
export const InboundRejectReason = z.enum(["DISABLED", "RATE_LIMITED",
  "SENDER_NOT_ALLOWED", "SENDER_AUTH_FAILED"]);
export const AttachmentSkip = z.enum(["TYPE_NOT_ALLOWED", "TOO_LARGE",
  "TYPE_MISMATCH", "TOO_MANY"]);
export type AttachmentSkip = z.infer<typeof AttachmentSkip>;
export const InboundFlag = z.enum(["SENDER_UNVERIFIED",
  "ATTACHMENT_SKIPPED"]);

/** What a received mail is for: a document to file, or a mail received
 * that reads as a resignation notice from a known employee. */
export const InboundKind = z.enum(["document", "resignation-mail"]);
export type InboundKind = z.infer<typeof InboundKind>;

export const RESIGNATION_MAIL_NOTE = "A mail received is not a signed " +
  "resignation. The employee confirms it in the app, or HR records it. " +
  "Notice starts only when HR books it.";

/** The classifier's reading of a mail (rules, not an AI call). */
export const ResignationMail = z.object({
  /** The words that matched, as written. */
  matchedPhrases: z.array(z.string()),
  /** A last working day written plainly in the mail, else null. */
  statedLastWorkingDay: IsoDate.nullable(),
  /** The Dubai date the mail was received: a suggestion only. */
  suggestedNoticeGivenDate: IsoDate,
  /** The engine's notice if HR booked on the suggested date. */
  noticePreview: z.object({
    noticeDays: z.number().int(),
    lastWorkingDate: IsoDate,
    settlementDueDate: IsoDate,
  }).nullable(),
  /** The exit request opened from this mail, once HR has opened it. */
  exitId: Id.nullable(),
  note: z.literal(RESIGNATION_MAIL_NOTE),
});
export type ResignationMail = z.infer<typeof ResignationMail>;

export const InboundItem = z.object({
  id: Id,
  kind: InboundKind,
  resignation: ResignationMail.nullable(),
  status: InboundStatus,
  receivedAt: Timestamp,
  fromAddress: z.string().nullable(),
  matchedEmployee: z.object({ employeeId: Id, name: z.string() })
    .nullable(),
  subject: z.string(),
  textPreview: z.string(),
  auth: SenderAuth,
  flags: z.array(InboundFlag),
  attachments: z.array(z.object({
    index: z.number().int(),
    fileName: z.string(),
    contentType: ReceiptContentType.nullable(),
    size: z.number().int(),
    status: z.enum(["kept", "skipped"]),
    skip: AttachmentSkip.nullable(),
  })),
  rejectReason: InboundRejectReason.nullable(),
  decision: z.object({
    by: Id,
    at: Timestamp,
    as: z.enum(["receipt", "claim-draft", "dismissed",
      "resignation-request"]),
    receiptIds: z.array(Id),
    claimId: Id.nullable(),
    exitId: Id.nullable(),
  }).nullable(),
});
export type InboundItem = z.infer<typeof InboundItem>;
export const InboundItemList = listOf(InboundItem);

export const InboundQuery = z.object({
  status: InboundStatus.optional(),
  before: Timestamp.optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const InboundAccept = z.object({
  as: z.enum(["receipt", "claim-draft"]),
  employeeId: Id,
  attachmentIndexes: z.array(z.number().int().min(0).max(9)).min(1).max(10)
    .refine((l) => new Set(l).size === l.length, "indexes must be unique"),
  title: z.string().trim().min(1).max(120).optional(),
}).refine((b) => b.as !== "claim-draft" || b.title !== undefined,
  { path: ["title"], message: "a draft claim needs a title" });
export type InboundAccept = z.infer<typeof InboundAccept>;

export const InboundDismiss = z.object({
  reason: z.enum(["spam", "duplicate", "not-relevant", "other"]),
});
export type InboundDismiss = z.infer<typeof InboundDismiss>;

/** HR books the notice date; the engine works out the rest. */
export const InboundOpenResignation = z.object({
  noticeGivenDate: IsoDate,
  agreedNoticeDays: z.number().int().min(0).optional(),
});
export type InboundOpenResignation = z.infer<typeof InboundOpenResignation>;

export const InboundHookParams = z.object({
  provider: z.enum(["postmark"]),
});
export const InboundAttachmentParams = z.object({
  id: Id,
  index: z.coerce.number().int().min(0).max(9),
});
export const InboundAttachmentContent = z.string();
