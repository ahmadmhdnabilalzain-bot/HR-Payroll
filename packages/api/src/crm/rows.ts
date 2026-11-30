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
} from "@payroll/contract";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

/**
 * The columns of each CRM table, aliased to the names of the contract
 * records, so a row IS the record (money is read as a float8 holding a
 * whole number of fils: every value is far below 2^53).
 */
export const LEAD_COLS = `id, name, contact_name AS "contactName", email,
  phone, source, offer_type AS "offerType", state, owner, on_day AS "on",
  field_values AS "values", note, reason,
  crm_company_id AS "companyId", contact_id AS "contactId",
  opp_id AS "oppId"`;
export const COMPANY_COLS = `id, name, name_ar AS "nameAr", trn, city,
  owner, on_day AS "on", customer_id AS "customerId"`;
export const CONTACT_COLS = `id, name, title, crm_company_id AS "companyId",
  email, phone, owner, on_day AS "on"`;
export const OPP_COLS = `id, name, crm_company_id AS "companyId",
  contact_id AS "contactId", lead_id AS "leadId",
  offer_type AS "offerType", stage, value::float8 AS value,
  close_by AS "closeBy", owner, on_day AS "on",
  field_values AS "values", note, lost_reason AS "lostReason",
  closed_on AS "closedOn", term_months AS "termMonths",
  renews_opp_id AS "renewsOppId"`;
export const ACTIVITY_COLS = `id, type, kind, subject, note,
  record_kind AS "recordKind", record_id AS "recordId", owner, due,
  done_on AS "doneOn", done_by AS "doneBy", by_user AS "by",
  on_day AS "on", origin`;
export const QUOTE_COLS = `id, ref, opp_id AS "oppId",
  crm_company_id AS "companyId", contact_id AS "contactId",
  current_version AS "current", history, state, by_user AS "by",
  on_day AS "on", submitted_by AS "submittedBy", needs,
  decided_by AS "decidedBy", decided_on AS "decidedOn",
  decide_reason AS "decideReason", sent_on AS "sentOn",
  answered_on AS "answeredOn", nudges, customer_id AS "customerId",
  invoice_draft_id AS "invoiceDraftId"`;
export const RENEWAL_COLS = `id, opp_id AS "oppId", due_on AS "dueOn",
  remind_on AS "remindOn", state, owner, on_day AS "on",
  renewal_opp_id AS "renewalOppId"`;
export const ATTACH_COLS = `id, kind, name, record_kind AS "recordKind",
  record_id AS "recordId", by_user AS "by", on_day AS "on"`;
export const EVENT_COLS = `id, record_kind AS "recordKind",
  record_id AS "recordId", on_day AS "on", by_user AS "by", kind,
  body AS "text"`;

export type Lead = CrmLead;
export type Opp = CrmOpportunity;

export const notFound = (what: string): CodedError =>
  new CodedError("CRM_NOT_FOUND", `No such ${what}`);

/** One row of a company-scoped table, or the coded 404. */
export async function one<T>(tx: Db, table: string, cols: string,
  companyId: string, id: string, what: string, lock = false): Promise<T> {
  const [r] = await tx.query<T>(
    `SELECT ${cols} FROM ${table} WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw notFound(what);
  return r;
}

export const loadLead = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmLead>(tx, "crm_leads", LEAD_COLS, c, id, "lead", lock);
export const loadCompany = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmCompany>(tx, "crm_companies", COMPANY_COLS, c, id, "company",
    lock);
export const loadContact = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmContact>(tx, "crm_contacts", CONTACT_COLS, c, id, "contact",
    lock);
export const loadOpp = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmOpportunity>(tx, "crm_opportunities", OPP_COLS, c, id,
    "opportunity", lock);
export const loadActivity = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmActivity>(tx, "crm_activities", ACTIVITY_COLS, c, id, "activity",
    lock);
export const loadQuote = (tx: Db, c: string, id: string, lock = false) =>
  one<CrmQuote>(tx, "crm_quotes", QUOTE_COLS, c, id, "quotation", lock);
export const loadRenewal = (tx: Db, c: string, id: string) =>
  one<CrmRenewal>(tx, "crm_renewals", RENEWAL_COLS, c, id, "renewal");

export type { CrmAttachment, CrmEvent };

const TABLE_OF = { lead: "crm_leads", contact: "crm_contacts",
  company: "crm_companies", opportunity: "crm_opportunities",
  quote: "crm_quotes", renewal: "crm_renewals" } as const;

/** The record a timeline, attachment or activity hangs on must exist. */
export async function assertRecord(tx: Db, companyId: string,
  kind: keyof typeof TABLE_OF, id: string): Promise<void> {
  const [r] = await tx.query(
    `SELECT 1 FROM ${TABLE_OF[kind]} WHERE company_id = $1 AND id = $2`,
    [companyId, id]);
  if (r === undefined) throw notFound(kind);
}
