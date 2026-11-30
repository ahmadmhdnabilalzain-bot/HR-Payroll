/**
 * Contracts in the demo: the register, the internal sign-off record,
 * obligations, attachments and links. Plain data and no clock. A contract
 * posts nothing to the books: a value is a figure on the record, in whole
 * fils (a safe integer), never a price list and never a booking.
 */
export type Fils = number;
/** The most a value may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;
export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

export const KINDS = ["customer", "supplier", "employee", "lease",
  "service"] as const;
export type Kind = (typeof KINDS)[number];

/** What the record keeps. "active", "expiring" and "expired" are worked
 * out from the dates (world.ts), never stored. */
export type Stored = "draft" | "in-review" | "signed-off" | "renewed" |
  "ended" | "declined";
export type Status = Stored | "active" | "expiring" | "expired";
export const STATUSES: readonly Status[] = ["draft", "in-review",
  "signed-off", "active", "expiring", "expired", "renewed", "ended",
  "declined"];

export interface Step {
  role: "reviewer" | "signatory";
  personId: string;
  state: "waiting" | "signed-off" | "declined";
  on: string;
  note: string;
}

export interface Contract {
  id: string;
  /** "CON-0001". A renewed version has its own reference. */
  ref: string;
  /** 1 for the first contract, one more for each renewal. */
  version: number;
  previousId: string | null;
  titleEn: string;
  titleAr: string;
  kind: Kind;
  /** The company's own side, free text. */
  ownParty: string;
  /** The other side, free text. */
  counterparty: string;
  ownerId: string;
  startOn: string;
  endOn: string;
  months: number;
  autoRenew: boolean;
  /** The day a renewal takes effect ("" when none). */
  renewalOn: string;
  noticeDays: number;
  /** Optional, whole fils, AED. Never for an employee-related contract. */
  value: Fils | null;
  templateId: string;
  clauseIds: string[];
  note: string;
  stored: Stored;
  steps: Step[];
  /** Why it was declined or ended ("" otherwise). */
  reason: string;
  by: string;
  on: string;
}

export type ContractFields = Pick<Contract, "titleEn" | "titleAr" | "kind" |
  "ownParty" | "counterparty" | "ownerId" | "startOn" | "endOn" |
  "autoRenew" | "renewalOn" | "noticeDays" | "value" | "templateId" |
  "clauseIds" | "note">;

export interface Obligation {
  id: string;
  contractId: string;
  title: string;
  ownerId: string;
  dueOn: string;
  done: boolean;
  doneOn: string;
  by: string;
  on: string;
}

/** A document kept with a contract: a document of the Documents module
 * (docId) or, when that module is off, a file name written down. */
export interface Attachment {
  id: string;
  contractId: string;
  docId: string;
  name: string;
  by: string;
  on: string;
}

export type LinkKind = "deal" | "purchase" | "supplier";
export const LINK_KINDS: readonly LinkKind[] = ["deal", "purchase",
  "supplier"];

/** A link to a record elsewhere: its id when a picker found it, and the
 * text as written (the only thing kept when the other module is off). */
export interface Link {
  id: string;
  contractId: string;
  kind: LinkKind;
  refId: string;
  text: string;
  by: string;
  on: string;
}

export type HistKind = "created" | "edited" | "sent" | "signed-off" |
  "declined" | "reopened" | "renewed" | "renewed-from" | "ended" |
  "ob-added" | "ob-done" | "ob-reopened" | "doc-added" | "doc-removed" |
  "link-added" | "link-removed";

export interface Hist {
  id: string;
  contractId: string;
  kind: HistKind;
  by: string;
  on: string;
  note: string;
}

export interface Settings {
  /** Remind this many days before the end. */
  expiryLeadDays: number;
  /** Remind this many days before the notice date. */
  noticeLeadDays: number;
  /** Who owns a new contract unless someone else is chosen. */
  ownerRole: "hr" | "gm";
  /** When on, whoever sent a contract for review cannot sign it off. */
  separateSigner: boolean;
}

export interface Counters {
  contract: number;
  obligation: number;
  attachment: number;
  link: number;
  hist: number;
}

export interface ContractsState {
  contracts: Contract[];
  obligations: Obligation[];
  attachments: Attachment[];
  links: Link[];
  history: Hist[];
  settings: Settings;
  next: Counters;
}

export interface ContractsSlice {
  contracts: ContractsState;
}

export const DEFAULT_SETTINGS: Settings = { expiryLeadDays: 30,
  noticeLeadDays: 14, ownerRole: "hr", separateSigner: false };
