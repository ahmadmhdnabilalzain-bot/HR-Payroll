import { z } from "zod";
import {
  CrmActivity,
  CrmAttachment,
  CrmCompany,
  CrmContact,
  CrmEvent,
  CrmFils,
  CrmLead,
  CrmOpportunity,
  CrmQuote,
  CrmRecordKind,
  CrmRenewal,
  CRM_ROLES,
  CrmTemplate,
  CrmTemplateEdits,
  CrmValues,
} from "./crm";
import { Id } from "./primitives";

/**
 * CRM API: request and response shapes of the `/v1/crm` routes (task
 * 16). The records are the ones in `crm.ts`.
 *
 * AMOUNTS ARE WHOLE FILS IN AN INTEGER, named `...Fils` or `value`,
 * `unit`, `total`: a deliberate choice for CRM. One unit runs through
 * the browser demo store, the engine (`@payroll/engine/crm`) and this
 * API, so no conversion (and no float) sits between a quotation on
 * screen and the figure the server computed. The finance modules keep
 * their own decimal wire text; the sales port converts at its edge.
 *
 * Request bodies are NOT strict: a field the server owns (a total, a
 * state, an id) that a client sends is dropped, never trusted.
 */

const Day = z.iso.date();
const Slug = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const Note = z.string().max(2000);
const Items = <T extends z.ZodType>(t: T) => z.object({ items: z.array(t) });
const CrmRoleEnum = z.enum(CRM_ROLES);
const OneId = z.object({ id: Id });

/* ------------------------------ leads ------------------------------ */

export const CrmLeadCreate = z.object({
  name: z.string().min(1).max(160),
  contactName: z.string().max(120).default(""),
  email: z.string().max(120).default(""),
  phone: z.string().max(30).default(""),
  source: Slug, offerType: Slug,
  values: CrmValues.default({}), note: Note.default(""),
  /** Managers may assign; a rep's lead is always their own. */
  owner: Id.optional(),
});
export type CrmLeadCreate = z.infer<typeof CrmLeadCreate>;

export const CrmLeadUpdate = z.object({
  name: z.string().min(1).max(160).optional(),
  contactName: z.string().max(120).optional(),
  email: z.string().max(120).optional(),
  phone: z.string().max(30).optional(),
  source: Slug.optional(), offerType: Slug.optional(),
  values: CrmValues.optional(), note: Note.optional(),
  state: z.enum(["new", "working", "qualified", "disqualified"])
    .optional(),
  /** A lost reason id, required with state `disqualified`. */
  reason: z.string().max(40).optional(),
  owner: Id.optional(),
});
export type CrmLeadUpdate = z.infer<typeof CrmLeadUpdate>;

export const CrmLeadConvert = z.object({
  /** The company's name; default: the lead's name. */
  companyName: z.string().min(1).max(160).optional(),
  opportunity: z.object({
    name: z.string().min(1).max(160).optional(),
    value: CrmFils, closeBy: Day,
    termMonths: z.number().int().min(1).max(120).nullable().default(null),
  }),
});
export type CrmLeadConvert = z.infer<typeof CrmLeadConvert>;

export const CrmLeadConverted = z.object({
  lead: CrmLead, company: CrmCompany, contact: CrmContact,
  opportunity: CrmOpportunity,
});

/* --------------------- companies and contacts ---------------------- */

export const CrmCompanyCreate = z.object({
  name: z.string().min(1).max(160), nameAr: z.string().max(160)
    .default(""), trn: z.string().max(15).default(""),
  city: z.string().max(80).default(""), owner: Id.optional(),
});
export const CrmCompanyUpdate = CrmCompanyCreate.partial();

export const CrmContactCreate = z.object({
  name: z.string().min(1).max(120), title: z.string().max(80)
    .default(""), companyId: Id.nullable().default(null),
  email: z.string().max(120).default(""),
  phone: z.string().max(30).default(""), owner: Id.optional(),
});
export const CrmContactUpdate = CrmContactCreate.partial();

/* ------------------------- opportunities --------------------------- */

export const CrmOppCreate = z.object({
  name: z.string().min(1).max(160),
  companyId: Id.nullable().default(null),
  contactId: Id.nullable().default(null),
  offerType: Slug,
  /** Default: the template's first stage. */
  stage: Slug.optional(),
  value: CrmFils, closeBy: Day,
  values: CrmValues.default({}), note: Note.default(""),
  termMonths: z.number().int().min(1).max(120).nullable().default(null),
  owner: Id.optional(),
});
export type CrmOppCreate = z.infer<typeof CrmOppCreate>;

export const CrmOppUpdate = z.object({
  name: z.string().min(1).max(160).optional(),
  companyId: Id.nullable().optional(),
  contactId: Id.nullable().optional(),
  offerType: Slug.optional(), value: CrmFils.optional(),
  closeBy: Day.optional(), values: CrmValues.optional(),
  note: Note.optional(),
  termMonths: z.number().int().min(1).max(120).nullable().optional(),
  owner: Id.optional(),
});
export type CrmOppUpdate = z.infer<typeof CrmOppUpdate>;

export const CrmOppMove = z.object({
  stage: Slug,
  /** A lost reason id: required when the stage is a lost stage. */
  lostReason: z.string().max(40).optional(),
});
export type CrmOppMove = z.infer<typeof CrmOppMove>;

export const CrmOppView = z.object({
  opportunity: CrmOpportunity,
  /** The renewal a won move created, or null. */
  renewal: CrmRenewal.nullable(),
});

/* --------------------------- activities ---------------------------- */

export const CrmActivityCreate = z.object({
  type: Slug, subject: z.string().min(1).max(160), note: Note.default(""),
  recordKind: CrmRecordKind, recordId: Id,
  owner: Id.optional(), due: Day.nullable().default(null),
});
export type CrmActivityCreate = z.infer<typeof CrmActivityCreate>;

export const CrmActivityUpdate = z.object({
  subject: z.string().min(1).max(160).optional(), note: Note.optional(),
  due: Day.nullable().optional(), owner: Id.optional(),
  /** true marks it done today; false reopens it. */
  done: z.boolean().optional(),
});

/* ----------------------------- quotes ------------------------------ */

export const CrmQuoteLineIn = z.object({
  offerType: Slug, description: z.string().min(1).max(200),
  qtyMilli: z.number().int().min(1).max(1_000_000_000),
  unit: CrmFils, discountBp: z.number().int().min(0).max(10_000)
    .default(0),
});

export const CrmQuoteCreate = z.object({
  oppId: Id, lines: z.array(CrmQuoteLineIn).min(1).max(60),
  note: Note.default(""),
});
export type CrmQuoteCreate = z.infer<typeof CrmQuoteCreate>;

export const CrmQuoteRevise = z.object({
  lines: z.array(CrmQuoteLineIn).min(1).max(60), note: Note.default(""),
});

export const CrmQuoteDecline = z.object({
  reason: z.string().min(1).max(400),
});

export const CrmQuoteAnswer = z.object({
  outcome: z.enum(["accepted", "rejected"]),
});

export const CrmQuoteConvert = z.object({
  /** Default: the opportunity's company name. */
  customerName: z.string().min(1).max(160).optional(),
});

export const CrmTotalsView = z.object({
  lines: z.array(z.object({ id: z.string(), gross: CrmFils,
    discount: CrmFils, net: CrmFils })),
  subtotal: CrmFils, discount: CrmFils, net: CrmFils, vat: CrmFils,
  total: CrmFils,
});
export type CrmTotalsView = z.infer<typeof CrmTotalsView>;

/** A quotation as served: the record and its server-side totals. */
export const CrmQuoteView = CrmQuote.extend({ totals: CrmTotalsView });
export type CrmQuoteView = z.infer<typeof CrmQuoteView>;

export const CrmQuoteConverted = z.object({
  quote: CrmQuoteView, customerId: z.string(), invoiceDraftId: z.string(),
  /** `sales`: the sales module made them; `crm-fallback`: this module. */
  via: z.enum(["sales", "crm-fallback"]),
});

export const CrmNudgeResult = z.object({
  /** True when a nudge was logged now. */
  nudged: z.boolean(), n: z.number().int(),
  nextOn: Day.nullable(),
  /** The engine's key: disabled, not-sent, answered, max, waiting, due. */
  why: z.string(),
  /** `demo-channel`: only logged, nothing was sent. */
  channel: z.literal("demo-channel"),
  quote: CrmQuoteView,
});

/* -------------------------- reports etc. --------------------------- */

export const CrmForecastView = z.object({
  byStage: z.array(z.object({ stage: z.string(), count: z.number().int(),
    value: CrmFils, probability: z.number().int(), weighted: CrmFils })),
  openCount: z.number().int(), openValue: CrmFils, weighted: CrmFils,
  wonCount: z.number().int(), wonValue: CrmFils,
  lostCount: z.number().int(),
  /** One row per opportunity: what the explain drawer adds up. */
  rows: z.array(z.object({ id: z.string(), stage: z.string(),
    value: CrmFils, probability: z.number().int(), weighted: CrmFils })),
});

export const CrmRenewalsQuery = z.object({
  withinDays: z.coerce.number().int().min(0).max(3650).default(30),
});

export const CrmRenewalDue = z.object({
  renewal: CrmRenewal,
  status: z.enum(["not-due", "reminder", "due", "overdue", "closed"]),
  oppName: z.string(),
});

export const CrmWinRateQuery = z.object({
  from: Day.optional(), to: Day.optional(),
});

export const CrmWinRateView = z.object({
  won: z.number().int(), lost: z.number().int(), open: z.number().int(),
  closed: z.number().int(), rateBp: z.number().int().nullable(),
  cycleDays: z.number().int().nullable(),
});

/* --------------------------- the rest ------------------------------ */

export const CrmSettingsPut = z.object({
  templateId: Slug, edits: CrmTemplateEdits.nullable().default(null),
});
export const CrmSettingsView = z.object({
  templateId: Slug, edits: CrmTemplateEdits.nullable(),
  /** The template in force: the shipped one with the edits laid on. */
  template: CrmTemplate,
  shipped: z.array(z.object({ id: Slug, name: z.object({
    en: z.string(), ar: z.string() }) })),
});

export const CrmSeatPut = z.object({ role: CrmRoleEnum.nullable() });
export const CrmSeatView = z.object({
  userId: Id, role: CrmRoleEnum, via: z.enum(["seat", "membership"]),
});

export const CrmAttachmentCreate = z.object({
  kind: Slug, name: z.string().min(1).max(160),
  recordKind: CrmRecordKind, recordId: Id,
});
export const CrmRecordQuery = z.object({
  recordKind: CrmRecordKind.optional(), recordId: Id.optional(),
});

export const CrmListQuery = z.object({
  /** Leads: a state. Opportunities: a stage. */
  state: z.string().max(40).optional(),
  owner: Id.optional(),
});

export const CrmLeadList = Items(CrmLead);
export const CrmCompanyList = Items(CrmCompany);
export const CrmContactList = Items(CrmContact);
export const CrmOppList = Items(CrmOpportunity);
export const CrmActivityList = Items(CrmActivity);
export const CrmQuoteList = Items(CrmQuoteView);
export const CrmRenewalList = Items(CrmRenewalDue);
export const CrmAttachmentList = Items(CrmAttachment);
export const CrmEventList = Items(CrmEvent);
export const CrmSeatList = Items(CrmSeatView);
export const CrmIdParams = OneId;
export const CrmUserParams = z.object({ userId: Id });
