/**
 * E-invoice exchange, DEMO ONLY. Plain data: nothing here opens a
 * connection and nothing is sent anywhere. Every provider in this
 * folder is the Demo provider, which keeps its records in memory.
 *
 * Money is whole fils in an integer (never a float). Times are passed
 * in as ISO strings; nothing here reads a clock.
 */
export type Fils = number;

export interface Party {
  name: string;
  /** 15 digits, or "" when none is held. */
  trn: string;
}

export interface ExchangeLine {
  description: string;
  /** Net of the line, in fils. */
  net: Fils;
  /** The tax on the line, in fils; null when it is not entered. */
  vat: Fils | null;
}

/** The invoice a person asks to exchange. */
export interface ExchangeInvoice {
  number: string;
  issueDate: string;
  seller: Party;
  buyer: Party;
  lines: ExchangeLine[];
}

/** What is handed to a provider: the invoice and the time of the ask. */
export interface Envelope {
  invoice: ExchangeInvoice;
  at: string;
}

/** An invoice a provider delivers to us. */
export interface IncomingInvoice {
  number: string;
  supplierName: string;
  issueDate: string;
  lines: ExchangeLine[];
}

/** The supplier bill an incoming invoice becomes: a draft, never booked. */
export interface DraftBill {
  state: "draft";
  supplierName: string;
  number: string;
  issueDate: string;
  lines: ExchangeLine[];
  /** Net plus tax of every line, in whole fils. */
  totalFils: Fils;
}

/** The switch. Off until a person turns it on. */
export interface ExchangeConfig {
  enabled: boolean;
}

export const EXCHANGE_DEFAULT: ExchangeConfig = { enabled: false };

/** Where a status poll has got to for one ref. */
export type PollState =
  | { state: "queued" }
  | { state: "accepted-for-exchange" }
  | { state: "rejected"; reasons: readonly string[] };

export type SendResult =
  | { outcome: "queued"; ref: string }
  | { outcome: "duplicate" | "not-ready" | "not-rejected" | "switch-off";
    reasons: readonly string[] };

export type StatusResult =
  | PollState
  | { state: "refused"; reasons: readonly string[] };

export type EventKind = "send" | "resend" | "status" | "receive" | "retry" |
  "refusal";

/** One line of the message log. The log is only ever appended to. */
export interface MessageEvent {
  at: string;
  kind: EventKind;
  ref?: string;
  invoiceNumber?: string;
  outcome: string;
  reasons: readonly string[];
  /** Who asked for it (an employee id), when the screen knows. */
  by?: string;
}
