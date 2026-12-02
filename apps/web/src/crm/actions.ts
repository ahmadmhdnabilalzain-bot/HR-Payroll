import type {
  CrmActivityKind,
  CrmQuoteLine,
  CrmRecordKind,
  CrmTemplate,
  CrmTemplateEdits,
  CrmValues,
} from "../api/contract";

/**
 * Every action of the CRM module (the reducer is state.ts). Each carries
 * `by` (a person id) and `on` (the demo clock's day, `YYYY-MM-DD`)
 * because a reducer never reads the clock. Ids are made in the reducer;
 * an input with `id: ""` is new. Wording of a decision: sign off,
 * decline (never "approved").
 */

export interface CompanyInput {
  id: string; name: string; nameAr: string; trn: string; city: string;
}
export interface ContactInput {
  id: string; name: string; title: string; companyId: string | null;
  email: string; phone: string;
}
export interface LeadInput {
  id: string; name: string; contactName: string; email: string;
  phone: string; source: string; offerType: string; values: CrmValues;
  note: string;
}
export interface OppInput {
  id: string; name: string; companyId: string | null;
  contactId: string | null; offerType: string; value: number;
  closeBy: string; values: CrmValues; note: string;
  termMonths: number | null;
}
export interface ActivityInput {
  type: string; kind: CrmActivityKind; subject: string; note: string;
  recordKind: CrmRecordKind; recordId: string; owner: string;
  due: string | null;
}
export interface QuoteInput {
  /** "" for a new quotation; otherwise saves the draft in place. */
  id: string; oppId: string; lines: Omit<CrmQuoteLine, "id">[];
  validUntil: string; note: string;
}

export type CrmAction =
  // The template (Setup, "CRM templates").
  | { type: "crm-template-set"; id: string; by: string; on: string }
  | { type: "crm-template-edit"; edits: CrmTemplateEdits | null;
    by: string; on: string }
  | { type: "crm-template-add"; template: CrmTemplate; by: string;
    on: string }
  // Companies, contacts, leads.
  | { type: "crm-company-save"; company: CompanyInput; by: string;
    on: string }
  | { type: "crm-contact-save"; contact: ContactInput; by: string;
    on: string }
  | { type: "crm-lead-save"; lead: LeadInput; by: string; on: string }
  | { type: "crm-lead-state"; id: string;
    state: "working" | "qualified" | "disqualified"; reason: string;
    by: string; on: string }
  | { type: "crm-lead-convert"; id: string; oppName: string; value: number;
    closeBy: string; by: string; on: string }
  // Opportunities and the pipeline.
  | { type: "crm-opp-save"; opp: OppInput; by: string; on: string }
  | { type: "crm-opp-move"; id: string; stage: string; lostReason: string;
    by: string; on: string }
  // Activities, attachments, timeline notes.
  | { type: "crm-activity-add"; activity: ActivityInput; by: string;
    on: string }
  | { type: "crm-activity-done"; id: string; by: string; on: string }
  | { type: "crm-activity-reopen"; id: string; by: string; on: string }
  | { type: "crm-attach"; recordKind: CrmRecordKind; recordId: string;
    kind: string; name: string; by: string; on: string }
  | { type: "crm-detach"; id: string; by: string; on: string }
  | { type: "crm-note"; recordKind: CrmRecordKind; recordId: string;
    text: string; by: string; on: string }
  // Quotations.
  | { type: "crm-quote-save"; quote: QuoteInput; by: string; on: string }
  | { type: "crm-quote-submit"; id: string; by: string; on: string }
  | { type: "crm-quote-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "crm-quote-takeback"; id: string; by: string; on: string }
  | { type: "crm-quote-send"; id: string; by: string; on: string }
  | { type: "crm-quote-answer"; id: string;
    verdict: "accepted" | "rejected"; by: string; on: string }
  | { type: "crm-quote-revise"; id: string; by: string; on: string }
  | { type: "crm-quote-convert"; id: string; by: string; on: string }
  | { type: "crm-nudge-send"; quoteId: string; by: string; on: string }
  // Renewals.
  | { type: "crm-renewal-start"; id: string; by: string; on: string }
  | { type: "crm-renewal-close"; id: string; verdict: "renewed" | "lost";
    by: string; on: string };

export const CRM_TYPES = ["crm-template-set", "crm-template-edit",
  "crm-template-add", "crm-company-save", "crm-contact-save",
  "crm-lead-save", "crm-lead-state", "crm-lead-convert", "crm-opp-save",
  "crm-opp-move", "crm-activity-add", "crm-activity-done",
  "crm-activity-reopen", "crm-attach", "crm-detach", "crm-note",
  "crm-quote-save", "crm-quote-submit", "crm-quote-decide",
  "crm-quote-takeback", "crm-quote-send", "crm-quote-answer",
  "crm-quote-revise", "crm-quote-convert", "crm-nudge-send",
  "crm-renewal-start", "crm-renewal-close"] as const;
