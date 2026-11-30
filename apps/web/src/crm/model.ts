import type {
  CrmActivity,
  CrmAttachment,
  CrmCompany,
  CrmContact,
  CrmEvent,
  CrmLead,
  CrmOpportunity,
  CrmQuote,
  CrmRenewal,
  CrmSettings,
  CrmTemplate,
} from "@payroll/contract";

/**
 * CRM in the demo: plain data and pure functions, so the rules are
 * tested without a screen. Money is whole fils in an integer. Nothing
 * here moves money or posts a journal: finance never depends on CRM
 * (contract 24dk). A converted quotation hands a customer and an invoice
 * DRAFT to the sales port (ports.ts); until the sales module is on, the
 * in-module fallback below keeps them.
 */

/** A customer made by "Convert to customer" while sales is off. */
export interface CrmCustomer {
  id: string;
  name: string;
  trn: string;
  fromCompanyId: string | null;
  by: string;
  on: string;
}

/** A sales invoice DRAFT made while sales is off. Never issued here. */
export interface CrmInvoiceDraft {
  id: string;
  customerId: string;
  quoteId: string;
  ref: string;
  /** Lines copied from the quote version in force, in fils. */
  total: number;
  by: string;
  on: string;
}

/** One contact attempt over the labelled Demo channel (no real send). */
export interface CrmMessage {
  id: string;
  quoteId: string;
  contactId: string | null;
  text: string;
  by: string;
  on: string;
}

export interface CrmCounters {
  company: number; contact: number; lead: number; opp: number;
  activity: number; quote: number; line: number; renewal: number;
  attachment: number; event: number; customer: number; draft: number;
  message: number;
}

export interface CrmState {
  settings: CrmSettings;
  /** Templates added as pure data (the "fifth template" path). */
  customTemplates: CrmTemplate[];
  companies: CrmCompany[];
  contacts: CrmContact[];
  leads: CrmLead[];
  opps: CrmOpportunity[];
  activities: CrmActivity[];
  quotes: CrmQuote[];
  renewals: CrmRenewal[];
  attachments: CrmAttachment[];
  events: CrmEvent[];
  customers: CrmCustomer[];
  invoiceDrafts: CrmInvoiceDraft[];
  messages: CrmMessage[];
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: CrmCounters;
}

export interface CrmSlice {
  crm: CrmState;
}

export const CRM_INITIAL: CrmState = {
  settings: { templateId: "bank-products", edits: null },
  customTemplates: [],
  companies: [], contacts: [], leads: [], opps: [], activities: [],
  quotes: [], renewals: [], attachments: [], events: [], customers: [],
  invoiceDrafts: [], messages: [],
  next: { company: 1, contact: 1, lead: 1, opp: 1, activity: 1, quote: 1,
    line: 1, renewal: 1, attachment: 1, event: 1, customer: 1, draft: 1,
    message: 1 },
};

/** The state's own view with the seeded rows in front (seed.ts). */
export interface World {
  companies: CrmCompany[];
  contacts: CrmContact[];
  leads: CrmLead[];
  opps: CrmOpportunity[];
  activities: CrmActivity[];
  quotes: CrmQuote[];
  renewals: CrmRenewal[];
  attachments: CrmAttachment[];
  events: CrmEvent[];
}
