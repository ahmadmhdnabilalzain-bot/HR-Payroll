import type { DemoState } from "../demo/state";

/**
 * The port Marketing reaches the CRM through (commercial-modules
 * contract, rule 3). Marketing never imports the crm folder: the real
 * adapter lives in wiring/marketing-crm.adapter.ts and is found by the
 * wiring module's glob. With CRM off (a client copy without it) every
 * function here has a fallback that works: audiences come only from
 * Marketing's own people, and a captured lead is kept in Marketing
 * ("own") instead of becoming a CRM lead.
 */

/** One person a CRM audience can hold, read only. */
export interface AudiencePerson {
  /** A stable key: the e-mail address (lower case) or `ref`. */
  key: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  origin: "crm-contact" | "crm-lead" | "own";
  /** The CRM record id, or the Marketing person id. */
  ref: string;
  /** For a lead: its state and source id; "" for a contact. */
  leadState: string;
  source: string;
}

/** What Marketing may know of a CRM lead it created. */
export interface LeadSnap { state: string; source: string }

export interface CrmPort {
  available(): boolean;
  /** Every contact and lead, read from the state passed in. */
  people(s: DemoState): AudiencePerson[];
  /** The state of CRM leads by id, read from the state passed in. */
  leads(s: DemoState): Record<string, LeadSnap>;
}

let crm: CrmPort | null = null;

/** Set once by the wiring module; `null` puts the fallback back. */
export const setCrmPort = (p: CrmPort | null): void => { crm = p; };
export const crmPort = (): CrmPort | null => crm;

/** True when a CRM is wired in and ready. */
export const crmOn = (): boolean => crm !== null && crm.available();

/** The audience people CRM offers, or none when CRM is off. */
export const crmPeople = (s: DemoState): AudiencePerson[] =>
  crmOn() ? crm!.people(s) : [];

/** The state of CRM leads by id, or none when CRM is off. */
export const crmLeads = (s: DemoState): Record<string, LeadSnap> =>
  crmOn() ? crm!.leads(s) : {};

/** What the lead-creating step needs (used by the wiring effect). */
export interface LeadIn {
  name: string;
  email: string;
  phone: string;
  company: string;
  /** A short note: where it came from (form, event, campaign). */
  note: string;
  by: string;
  on: string;
}
