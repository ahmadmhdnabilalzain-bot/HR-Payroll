import type { DemoData, Issue } from "../demo/data/types";

/** ISO date `n` days from `iso` (civil dates, no zone). */
export function addDays(iso: string, n: number): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10))) + n * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

/** An expiring document is on the list 30 days before it ends. */
export function expirySince(expiresOn: string, daysLeft: number,
  asOf: string): string {
  const flagged = daysLeft <= 30 ? addDays(expiresOn, -30) : asOf;
  return flagged < asOf ? flagged : asOf;
}

/**
 * Since when an open pay-run issue stands, as its item page says: an
 * expiry from the day it reached the 30-day list, anything else from
 * the day the run was checked.
 */
export function issueSince(i: Issue, d: DemoData): string {
  const asOf = d.payCalendar().asOf;
  const doc = i.code === "DOCUMENT_EXPIRING"
    ? d.documents().find((x) => x.id === i.subjectId) : undefined;
  return doc === undefined ? asOf
    : expirySince(doc.expiresOn, doc.daysLeft, asOf);
}
