import { z } from "zod";

/**
 * CRM and sales pipeline: the shapes (LEDGER 24dk, contract
 * docs/specs/2026-11-30-commercial-modules-contract.md).
 *
 * Two kinds of thing live here:
 *  1. The TEMPLATE: industry meaning held as DATA (stages with
 *     probabilities, custom fields, offer types, required attachments,
 *     the renewal rule, activity types, nudge and quote rules, the
 *     words the client uses). A new client type is a new constant that
 *     passes `CrmTemplate`; no code changes (the fifth-template test).
 *  2. The RECORDS a template shapes: companies, contacts, leads,
 *     opportunities, activities, quotations, renewals, attachments.
 *
 * Amounts are WHOLE FILS in an integer (never a float), the same unit
 * the demo store and the engine use; the engine's crm functions take and
 * return these shapes structurally. Dates are `YYYY-MM-DD`.
 *
 * No claim of compliance, KYC or regulation is made by any shape here:
 * "required documents" are the client's own checklist, named by them.
 */

/** Largest amount a single field may hold: 10 billion AED in fils. */
export const CRM_MAX_FILS = 1_000_000_000_000;
export const CrmFils = z.number().int().min(0).max(CRM_MAX_FILS);
const Day = z.iso.date();
const Slug = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const Words = z.strictObject({ en: z.string().min(1).max(120),
  ar: z.string().min(1).max(120) });
export type CrmWords = z.infer<typeof Words>;
const Note = z.string().max(2000);

/** Who may do what in CRM (seat permissions, contract section 1). */
export const CRM_ROLES = ["sales_manager", "sales_rep", "finance_read"] as
  const;
export type CrmRole = (typeof CRM_ROLES)[number];

/* ------------------------------------------------------------------ */
/* The template                                                        */
/* ------------------------------------------------------------------ */

export const CrmStageKind = z.enum(["open", "won", "lost"]);
export type CrmStageKind = z.infer<typeof CrmStageKind>;

export const CrmStage = z.strictObject({
  id: Slug,
  label: Words,
  /** Chance of winning, 0 to 100. A won stage is 100, a lost stage 0. */
  probability: z.number().int().min(0).max(100),
  kind: CrmStageKind,
  /** Attachment kinds (ids from `attachmentKinds`) the record must hold
   * before it may ENTER this stage: the client's own checklist. */
  requiredAttachments: z.array(Slug).max(12),
  /** Custom field keys that must be filled before entering the stage. */
  requiredFields: z.array(Slug).max(12),
});
export type CrmStage = z.infer<typeof CrmStage>;

export const CrmFieldType = z.enum(["text", "number", "date", "money",
  "choice"]);
export type CrmFieldType = z.infer<typeof CrmFieldType>;

export const CrmField = z.strictObject({
  key: Slug,
  label: Words,
  type: CrmFieldType,
  required: z.boolean(),
  /** For a choice: the allowed values. */
  options: z.array(z.strictObject({ value: Slug, label: Words })).max(40),
  appliesTo: z.enum(["lead", "opportunity", "both"]),
});
export type CrmField = z.infer<typeof CrmField>;

/** What is being sold: product, account, card, policy, package ... */
export const CrmOfferType = z.strictObject({
  id: Slug,
  label: Words,
  /** A unit word for quote lines ("card", "tonne", "policy"). */
  unit: Words,
  /** Term in months a won offer of this type runs; null: no term. */
  termMonths: z.number().int().min(1).max(120).nullable(),
});
export type CrmOfferType = z.infer<typeof CrmOfferType>;

export const CrmAttachmentKind = z.strictObject({
  id: Slug,
  label: Words,
});
export type CrmAttachmentKind = z.infer<typeof CrmAttachmentKind>;

export const CrmRenewalRule = z.strictObject({
  enabled: z.boolean(),
  /** Months from the won date to the renewal date; null: use the
   * offer type's term, and no renewal when that is null too. */
  termMonths: z.number().int().min(1).max(120).nullable(),
  /** Reminder this many days before the renewal date (default 30). */
  remindDaysBefore: z.number().int().min(0).max(365),
  ownerRole: z.enum(["account_owner", "sales_manager"]),
  /** Attachment kinds the reminder carries (policy schedule ...). */
  attachKinds: z.array(Slug).max(12),
  /** The stage a renewal enters the pipeline at, "" for none. */
  renewalStage: z.union([Slug, z.literal("")]),
});
export type CrmRenewalRule = z.infer<typeof CrmRenewalRule>;

export const CrmActivityKind = z.enum(["call", "meeting", "task", "note"]);
export type CrmActivityKind = z.infer<typeof CrmActivityKind>;

export const CrmActivityType = z.strictObject({
  id: Slug,
  label: Words,
  kind: CrmActivityKind,
});
export type CrmActivityType = z.infer<typeof CrmActivityType>;

/** Follow-up nudges for quotes sent and not answered. */
export const CrmNudgeRule = z.strictObject({
  enabled: z.boolean(),
  /** First nudge this many days after the quote was sent. */
  afterDays: z.number().int().min(1).max(90),
  /** Then every this many days. */
  everyDays: z.number().int().min(1).max(90),
  /** At most this many nudges per quote. */
  max: z.number().int().min(1).max(10),
});
export type CrmNudgeRule = z.infer<typeof CrmNudgeRule>;

/** One tier of the quote sign-off route: a quote of at least `minTotal`
 * fils needs this role to sign it off. The highest tier reached rules. */
export const CrmSignTier = z.strictObject({
  minTotal: CrmFils,
  role: z.enum(["sales_manager", "gm"]),
});
export type CrmSignTier = z.infer<typeof CrmSignTier>;

export const CrmQuoteRule = z.strictObject({
  validityDays: z.number().int().min(1).max(365),
  /** VAT rate in whole percent shown on the quotation (UAE: 5). */
  vatPercent: z.number().int().min(0).max(100),
  /** Quotes below the first tier need no second person. */
  tiers: z.array(CrmSignTier).max(5),
  /** Attachment kinds the quote must carry before it is sent. */
  sendRequires: z.array(Slug).max(12),
});
export type CrmQuoteRule = z.infer<typeof CrmQuoteRule>;

/** The words this client uses for the nouns of the module. */
export const CrmVocabulary = z.strictObject({
  lead: Words, leads: Words, opportunity: Words, opportunities: Words,
  offer: Words, quote: Words, quotes: Words, renewal: Words,
  renewals: Words, customer: Words,
});
export type CrmVocabulary = z.infer<typeof CrmVocabulary>;

export const CrmTemplate = z.strictObject({
  id: Slug,
  version: z.number().int().min(1),
  name: Words,
  description: Words,
  vocabulary: CrmVocabulary,
  stages: z.array(CrmStage).min(3).max(12),
  fields: z.array(CrmField).max(30),
  offerTypes: z.array(CrmOfferType).min(1).max(30),
  attachmentKinds: z.array(CrmAttachmentKind).max(30),
  leadSources: z.array(z.strictObject({ id: Slug, label: Words }))
    .min(1).max(20),
  lostReasons: z.array(z.strictObject({ id: Slug, label: Words }))
    .min(1).max(20),
  activityTypes: z.array(CrmActivityType).min(1).max(12),
  renewal: CrmRenewalRule,
  nudge: CrmNudgeRule,
  quote: CrmQuoteRule,
}).superRefine((t, ctx) => {
  const bad = (message: string, path: (string | number)[]): void =>
    void ctx.addIssue({ code: "custom", message, path });
  const stageIds = new Set<string>();
  t.stages.forEach((s, i) => {
    if (stageIds.has(s.id)) bad("duplicate stage id", ["stages", i]);
    stageIds.add(s.id);
    if (s.kind === "won" && s.probability !== 100) {
      bad("a won stage is 100", ["stages", i, "probability"]);
    }
    if (s.kind === "lost" && s.probability !== 0) {
      bad("a lost stage is 0", ["stages", i, "probability"]);
    }
  });
  if (!t.stages.some((s) => s.kind === "won")) {
    bad("needs a won stage", ["stages"]);
  }
  if (!t.stages.some((s) => s.kind === "lost")) {
    bad("needs a lost stage", ["stages"]);
  }
  if (t.stages[0]?.kind !== "open") {
    bad("the first stage is open", ["stages", 0]);
  }
  const kinds = new Set(t.attachmentKinds.map((k) => k.id));
  const fields = new Set(t.fields.map((f) => f.key));
  t.stages.forEach((s, i) => {
    s.requiredAttachments.forEach((k) => {
      if (!kinds.has(k)) bad(`unknown attachment kind ${k}`,
        ["stages", i, "requiredAttachments"]);
    });
    s.requiredFields.forEach((k) => {
      if (!fields.has(k)) bad(`unknown field ${k}`,
        ["stages", i, "requiredFields"]);
    });
  });
  [...t.renewal.attachKinds, ...t.quote.sendRequires].forEach((k) => {
    if (!kinds.has(k)) bad(`unknown attachment kind ${k}`, ["attachmentKinds"]);
  });
  if (t.renewal.renewalStage !== "" &&
    !stageIds.has(t.renewal.renewalStage)) {
    bad("renewal stage is not a stage", ["renewal", "renewalStage"]);
  }
  if (new Set(t.fields.map((f) => f.key)).size !== t.fields.length) {
    bad("duplicate field key", ["fields"]);
  }
  if (new Set(t.offerTypes.map((o) => o.id)).size !== t.offerTypes.length) {
    bad("duplicate offer type", ["offerTypes"]);
  }
  t.fields.forEach((f, i) => {
    if (f.type === "choice" && f.options.length === 0) {
      bad("a choice field lists its options", ["fields", i, "options"]);
    }
  });
  const tiers = t.quote.tiers.map((x) => x.minTotal);
  if (tiers.some((v, i) => i > 0 && v <= tiers[i - 1]!)) {
    bad("sign-off tiers rise", ["quote", "tiers"]);
  }
});
export type CrmTemplate = z.infer<typeof CrmTemplate>;

/** The edits a client makes on top of a shipped template. */
export const CrmTemplateEdits = z.strictObject({
  stages: z.array(CrmStage).min(3).max(12).optional(),
  fields: z.array(CrmField).max(30).optional(),
  renewal: CrmRenewalRule.optional(),
  nudge: CrmNudgeRule.optional(),
  quote: CrmQuoteRule.optional(),
});
export type CrmTemplateEdits = z.infer<typeof CrmTemplateEdits>;

/* ------------------------------------------------------------------ */
/* The records                                                         */
/* ------------------------------------------------------------------ */

/** Custom field values by key: text, number (fils for money), date. */
export const CrmValues = z.record(Slug, z.union([z.string().max(400),
  z.number()]));
export type CrmValues = z.infer<typeof CrmValues>;

/** The kind of record a timeline, attachment or activity hangs on. */
export const CrmRecordKind = z.enum(["lead", "contact", "company",
  "opportunity", "quote", "renewal"]);
export type CrmRecordKind = z.infer<typeof CrmRecordKind>;

export const CrmCompany = z.strictObject({
  id: z.string(), name: z.string().min(1).max(160),
  nameAr: z.string().max(160), trn: z.string().max(15),
  city: z.string().max(80), owner: z.string(), on: Day,
  /** The customer master id once converted (sales port). */
  customerId: z.string().nullable(),
});
export type CrmCompany = z.infer<typeof CrmCompany>;

export const CrmContact = z.strictObject({
  id: z.string(), name: z.string().min(1).max(120),
  title: z.string().max(80), companyId: z.string().nullable(),
  email: z.string().max(120), phone: z.string().max(30),
  owner: z.string(), on: Day,
});
export type CrmContact = z.infer<typeof CrmContact>;

export const CrmLeadState = z.enum(["new", "working", "qualified",
  "disqualified", "converted"]);
export type CrmLeadState = z.infer<typeof CrmLeadState>;

export const CrmLead = z.strictObject({
  id: z.string(), name: z.string().min(1).max(160),
  contactName: z.string().max(120), email: z.string().max(120),
  phone: z.string().max(30), source: Slug, offerType: Slug,
  state: CrmLeadState, owner: z.string(), on: Day,
  values: CrmValues, note: Note,
  /** Why it was disqualified (a lost reason id), or "". */
  reason: z.string().max(40),
  /** Set when converted. */
  companyId: z.string().nullable(),
  contactId: z.string().nullable(),
  oppId: z.string().nullable(),
});
export type CrmLead = z.infer<typeof CrmLead>;

export const CrmOpportunity = z.strictObject({
  id: z.string(), name: z.string().min(1).max(160),
  companyId: z.string().nullable(), contactId: z.string().nullable(),
  leadId: z.string().nullable(), offerType: Slug,
  stage: Slug, value: CrmFils, closeBy: Day,
  owner: z.string(), on: Day, values: CrmValues, note: Note,
  /** Lost reason id, set only in a lost stage. */
  lostReason: z.string().max(40),
  /** Day the stage became won or lost, or null while open. */
  closedOn: Day.nullable(),
  /** Term in months of what was won; null: no term, no renewal. */
  termMonths: z.number().int().min(1).max(120).nullable(),
  /** The opportunity this one renews, or null. */
  renewsOppId: z.string().nullable(),
});
export type CrmOpportunity = z.infer<typeof CrmOpportunity>;

export const CrmActivity = z.strictObject({
  id: z.string(), type: Slug, kind: CrmActivityKind,
  subject: z.string().min(1).max(160), note: Note,
  recordKind: CrmRecordKind, recordId: z.string(),
  owner: z.string(), due: Day.nullable(),
  /** Set when done. */
  doneOn: Day.nullable(), doneBy: z.string().nullable(),
  by: z.string(), on: Day,
  /** "nudge" and "renewal" when the module made it, else "hand". */
  origin: z.enum(["hand", "nudge", "renewal"]),
});
export type CrmActivity = z.infer<typeof CrmActivity>;

export const CrmQuoteLine = z.strictObject({
  id: z.string(), offerType: Slug,
  description: z.string().min(1).max(200),
  /** Quantity in thousandths (1.5 = 1500), so no float is stored. */
  qtyMilli: z.number().int().min(1).max(1_000_000_000),
  /** Unit price in fils, before VAT. */
  unit: CrmFils,
  /** Discount in basis points of the line (0 to 10000). */
  discountBp: z.number().int().min(0).max(10_000),
});
export type CrmQuoteLine = z.infer<typeof CrmQuoteLine>;

export const CrmQuoteState = z.enum(["draft", "waiting", "signed-off",
  "declined", "sent", "accepted", "rejected", "expired", "converted"]);
export type CrmQuoteState = z.infer<typeof CrmQuoteState>;

/** One saved version of a quotation: the lines as they were. */
export const CrmQuoteVersion = z.strictObject({
  n: z.number().int().min(1), lines: z.array(CrmQuoteLine),
  validUntil: Day, by: z.string(), on: Day, note: Note,
});
export type CrmQuoteVersion = z.infer<typeof CrmQuoteVersion>;

export const CrmQuote = z.strictObject({
  id: z.string(),
  /** "Q-0001": the number printed on the quotation. */
  ref: z.string(),
  oppId: z.string(), companyId: z.string().nullable(),
  contactId: z.string().nullable(),
  /** The version in force, and the earlier ones. */
  current: CrmQuoteVersion,
  history: z.array(CrmQuoteVersion),
  state: CrmQuoteState,
  by: z.string(), on: Day,
  submittedBy: z.string().nullable(),
  /** Role that must sign off, from the amount; null: none needed. */
  needs: z.enum(["sales_manager", "gm"]).nullable(),
  decidedBy: z.string().nullable(), decidedOn: Day.nullable(),
  decideReason: z.string().max(400),
  sentOn: Day.nullable(), answeredOn: Day.nullable(),
  nudges: z.array(Day),
  customerId: z.string().nullable(),
  invoiceDraftId: z.string().nullable(),
});
export type CrmQuote = z.infer<typeof CrmQuote>;

export const CrmRenewalState = z.enum(["open", "renewed", "lost"]);
export type CrmRenewalState = z.infer<typeof CrmRenewalState>;

export const CrmRenewal = z.strictObject({
  id: z.string(), oppId: z.string(),
  /** The day the term ends. */
  dueOn: Day, remindOn: Day, state: CrmRenewalState,
  owner: z.string(), on: Day,
  /** The renewal opportunity, when one was started. */
  renewalOppId: z.string().nullable(),
});
export type CrmRenewal = z.infer<typeof CrmRenewal>;

export const CrmAttachment = z.strictObject({
  id: z.string(), kind: Slug, name: z.string().min(1).max(160),
  recordKind: CrmRecordKind, recordId: z.string(),
  by: z.string(), on: Day,
});
export type CrmAttachment = z.infer<typeof CrmAttachment>;

/** A dated line of a record's timeline. */
export const CrmEvent = z.strictObject({
  id: z.string(), recordKind: CrmRecordKind, recordId: z.string(),
  on: Day, by: z.string(), kind: Slug, text: z.string().max(400),
});
export type CrmEvent = z.infer<typeof CrmEvent>;

/** The settings a client keeps beside the template. */
export const CrmSettings = z.strictObject({
  /** The template in force (a shipped or added template id). */
  templateId: Slug,
  /** Edits on top of it; null: none. */
  edits: CrmTemplateEdits.nullable(),
});
export type CrmSettings = z.infer<typeof CrmSettings>;
