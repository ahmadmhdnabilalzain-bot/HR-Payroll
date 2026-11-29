import { daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { displayDate, plural } from "./display";
import type { DemoCompany } from "./types";
import { salaryFile } from "./workforce";

/**
 * bb6: the government letters register. Letters and notices that come
 * IN from authorities (an inspection notice, an immigration notice, an
 * insurance regulator's query, a tax authority's request). FICTIONAL:
 * the authority names are generic, nothing here is a finding, a fine
 * or a claim, and every reference carries the DEMO prefix. HR owns
 * them: each has an owner, a received date, a due date and a status.
 */

export type GovStatus = "new" | "in-progress" | "replied" | "closed";

export const GOV_STATUS_WORD: Record<GovStatus, string> = {
  new: "New", "in-progress": "In progress", replied: "Replied",
  closed: "Closed" };

export interface GovAttachment { name: string; size: string }
export interface GovComment { byId: string; on: string; text: string }

export interface GovLetter {
  id: string;
  authority: string;
  subject: string;
  reference: string;
  receivedOn: string;
  dueOn: string;
  status: GovStatus;
  /** The HR person handling it. */
  ownerId: string;
  /** The person it is about, or null for the company. */
  employeeId: string | null;
  summary: string;
  /** What the reply must cover, in the order HR works through it. */
  asks: string[];
  attachments: GovAttachment[];
  comments: GovComment[];
  repliedOn: string | null;
}

type Seed = Omit<GovLetter, "comments"> & { comments: [string, string,
  string][] };

const SEEDS: readonly Seed[] = [
  { id: "gl-001", authority: "Labour ministry",
    subject: "Notice of a routine inspection visit",
    reference: "DEMO-LM-2026-0418", receivedOn: "2026-10-14",
    dueOn: "2026-10-24", status: "in-progress", ownerId: "emp-029",
    employeeId: null,
    summary: "An inspector will visit the head office. Please have the " +
      "records listed ready, and confirm a contact person.",
    get asks() {
      return ["Confirm a contact person and a visit date",
        "Employment contracts for the people listed",
        "Labour cards for the people listed",
        `September ${salaryFile()}`];
    },
    attachments: [{ name: "inspection-notice.pdf", size: "212 KB" }],
    repliedOn: null,
    comments: [["emp-029", "2026-10-15", "Contracts pulled for all " +
      "five. Waiting on Nimal Perera's renewed labour card."],
    ["emp-028", "2026-10-21", "Please send what we have and say the " +
      "card follows."]] },
  { id: "gl-002", authority: "Tax authority",
    subject: "Request for payroll records for the tax period",
    reference: "DEMO-TA-2026-1102", receivedOn: "2026-10-22",
    dueOn: "2026-10-27", status: "new", ownerId: "emp-028",
    employeeId: null,
    summary: "A request for the payroll summary of the last tax period " +
      "and the list of people paid in it.",
    asks: ["Payroll summary for the period", "List of people paid"],
    attachments: [{ name: "records-request.pdf", size: "96 KB" }],
    repliedOn: null, comments: [] },
  { id: "gl-003", authority: "Immigration authority",
    subject: "Residence visa renewal reminder",
    reference: "DEMO-IM-2026-7731", receivedOn: "2026-10-20",
    dueOn: "2026-11-08", status: "in-progress", ownerId: "emp-029",
    employeeId: "emp-017",
    summary: "A reminder that a residence visa sponsored by the company " +
      "ends soon, with the steps to renew it.",
    asks: ["Confirm the renewal application", "Book the medical test"],
    attachments: [{ name: "visa-reminder.pdf", size: "74 KB" },
      { name: "application-receipt.pdf", size: "51 KB" }],
    repliedOn: null,
    comments: [["emp-029", "2026-10-21", "Application already in. " +
      "Biometrics booked for 29 October."]] },
  { id: "gl-004", authority: "Health insurance regulator",
    subject: "Query: medical cover for new joiners",
    reference: "DEMO-HI-2026-0263", receivedOn: "2026-10-26",
    dueOn: "2026-11-09", status: "new", ownerId: "emp-028",
    employeeId: null,
    summary: "A question about how soon new joiners are added to the " +
      "company's medical cover, with a form to fill in.",
    asks: ["Fill in the cover form", "List joiners since 1 September"],
    attachments: [{ name: "cover-query.pdf", size: "128 KB" },
      { name: "cover-form.pdf", size: "64 KB" }],
    repliedOn: null, comments: [] },
  { id: "gl-005", authority: "Labour ministry",
    subject: "Labour card renewal notice",
    reference: "DEMO-LM-2026-0377", receivedOn: "2026-10-05",
    dueOn: "2026-10-18", status: "replied", ownerId: "emp-029",
    employeeId: "emp-020",
    summary: "A notice that a labour card ends on 18 October, asking " +
      "the company to renew it.",
    asks: ["Send the renewal application"],
    attachments: [{ name: "card-notice.pdf", size: "58 KB" }],
    repliedOn: "2026-10-16",
    comments: [["emp-029", "2026-10-16", "Replied: application sent, " +
      "waiting for the new card."]] },
  { id: "gl-006", authority: "Immigration authority",
    subject: "Establishment card details: please confirm",
    reference: "DEMO-IM-2026-6120", receivedOn: "2026-09-14",
    dueOn: "2026-09-28", status: "closed", ownerId: "emp-028",
    employeeId: null,
    summary: "A request to confirm the company's address and signatory " +
      "on the establishment card.",
    asks: ["Confirm the address", "Confirm the signatory"],
    attachments: [{ name: "establishment-query.pdf", size: "88 KB" }],
    repliedOn: "2026-09-22",
    comments: [["emp-028", "2026-09-22", "Confirmed. Closed after the " +
      "authority's acknowledgement."]] },
];

const OPEN: ReadonlySet<GovStatus> = new Set(["new", "in-progress"]);
export const isOpenGov = (s: GovStatus): boolean => OPEN.has(s);

/** "Overdue by 3 days", "Due today", "Due in 12 days", "Replied". */
export function govDueWords(l: { dueOn: string; status: GovStatus })
  : string {
  if (!isOpenGov(l.status)) return GOV_STATUS_WORD[l.status];
  const d = daysBetween(AS_OF, l.dueOn);
  if (d < 0) return `Overdue by ${plural(-d, "day", "days")}`;
  return d === 0 ? "Due today" : `Due in ${plural(d, "day", "days")}`;
}

/** Overdue first, then the soonest due; replied and closed last. */
export function sortGov<T extends { dueOn: string; status: GovStatus }>(
  rows: readonly T[]): T[] {
  const rank = (l: T) => isOpenGov(l.status) ? 0
    : l.status === "replied" ? 1 : 2;
  return [...rows].sort((a, b) => rank(a) - rank(b) ||
    a.dueOn.localeCompare(b.dueOn));
}

/** The register as the data holds it, overdue first. */
export function governmentLetters(c: DemoCompany): GovLetter[] {
  const ids = new Set(c.employees.map((e) => e.id));
  return sortGov(SEEDS.filter((s) => s.employeeId === null ||
    ids.has(s.employeeId)).map((s) => ({ ...s, asks: [...s.asks],
    attachments: s.attachments.map((a) => ({ ...a })),
    comments: s.comments.map(([byId, on, text]) => ({ byId, on,
      text })) })));
}

export interface GovCounts { open: number; overdue: number;
  dueToday: number; new: number; inProgress: number; replied: number;
  closed: number }

export function countGov(rows: readonly { dueOn: string;
  status: GovStatus }[]): GovCounts {
  const open = rows.filter((r) => isOpenGov(r.status));
  return { open: open.length,
    overdue: open.filter((r) => r.dueOn < AS_OF).length,
    dueToday: open.filter((r) => r.dueOn === AS_OF).length,
    new: rows.filter((r) => r.status === "new").length,
    inProgress: rows.filter((r) => r.status === "in-progress").length,
    replied: rows.filter((r) => r.status === "replied").length,
    closed: rows.filter((r) => r.status === "closed").length };
}

export const governmentLetterCounts = (c: DemoCompany): GovCounts =>
  countGov(governmentLetters(c));

export const govDate = displayDate;

export const GOV_NOTE = "Letters from authorities, kept by HR. " +
  "Replies are drafted here and sent by HR.";
