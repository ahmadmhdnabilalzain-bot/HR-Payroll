import type { Visit } from "./model";

/**
 * The ports the helpdesk reaches other modules through (contract rule 3).
 * Each has a fallback that works when the other module is deleted from a
 * client copy; nothing else imports CRM, sales or a field service.
 */

/** A customer or company as the helpdesk shows it. */
export interface KnownCustomer { ref: string; name: string; company: string }

/** CRM contacts and sales customers, as helpdesk sees them. */
export interface CustomerPort {
  available(): boolean;
  /** The customer an e-mail address belongs to, or null. */
  byEmail(email: string): KnownCustomer | null;
  /** Customers that match typed text (name or company), at most `max`. */
  search(text: string, max: number): KnownCustomer[];
}

/** A field service module, if one is ever added: books the visit. */
export interface VisitPort {
  available(): boolean;
  request(v: Pick<Visit, "ticketId" | "site" | "from" | "to">):
    { visitId: string };
}

let customers: CustomerPort | null = null;
let visits: VisitPort | null = null;

export const setCustomerPort = (p: CustomerPort | null): void => {
  customers = p;
};
export const setVisitPort = (p: VisitPort | null): void => { visits = p; };
export const customerPort = (): CustomerPort | null => customers;
export const visitPort = (): VisitPort | null => visits;

/** With CRM off there is nobody to look up: the typed name is kept. */
export function lookupCustomer(email: string, port: CustomerPort | null):
  KnownCustomer | null {
  return port === null || !port.available() ? null : port.byEmail(email);
}

export function findCustomers(text: string, port: CustomerPort | null,
  max = 5): KnownCustomer[] {
  return port === null || !port.available() || text.trim() === ""
    ? [] : port.search(text, max);
}
