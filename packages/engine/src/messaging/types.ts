/**
 * The messaging channel port (LEDGER 24cw, gap row 29). A channel is how
 * a short notice, or a locked payslip file's link, reaches a person's
 * phone through a messaging app. This file holds types and constants
 * only: no network, no clock, no randomness.
 *
 * Rules every type here obeys:
 * - there is no credential in the port: a real channel is configured
 *   with the NAME of a secret, which this port does not even carry;
 * - a message never carries an amount: each kind has a short list of
 *   parameters it may take, and none of them is money;
 * - the password of a locked file is never a value here, only the id of
 *   a rule the person can work out for themselves.
 */

/** The implementations a company can choose between. */
export type MessageChannelId = "demo" | "messaging-app";

export const MESSAGE_CHANNEL_IDS: readonly MessageChannelId[] =
  ["demo", "messaging-app"];

/** What is sent. Every kind has its own parameter list. */
export type MessageKind =
  | "payslip-ready" | "pay-paid" | "leave-booked" | "leave-declined"
  | "decision-request" | "test-notice";

export const MESSAGE_KINDS: readonly MessageKind[] = ["payslip-ready",
  "pay-paid", "leave-booked", "leave-declined", "decision-request",
  "test-notice"];

/** The kinds a company switches on or off for employees. */
export type NoticeKind = Exclude<MessageKind, "decision-request"
  | "test-notice">;

export const NOTICE_KINDS: readonly NoticeKind[] = ["payslip-ready",
  "pay-paid", "leave-booked", "leave-declined"];

/** The per-client setting `channel` of the module `messaging`. */
export interface MessagingSetting {
  id: MessageChannelId;
  /** Demo channel: the last four digits that the demo cannot reach. */
  unreachable: readonly string[];
  /** Which notices go out; a kind left out is off. */
  notices: Readonly<Partial<Record<NoticeKind, boolean>>>;
}

export interface MessageChannelDescription {
  id: MessageChannelId;
  /** True: nothing real is reached; no screen may read it as a link. */
  simulated: boolean;
  /** The words key of the channel's label and of its plain help. */
  labelKey: string;
  helpKey: string;
}

/** The one rule that locks a payslip file, by id. No value is kept. */
export type PasswordRuleId = "birth-day-month-last4";

export interface MessageIntent {
  kind: MessageKind;
  /** The phone, as typed by its owner (a demo number). */
  to: string;
  /** Only the parameters the kind allows. */
  params: Readonly<Record<string, string>>;
  /** The delivery number: made by the caller, never by a clock. */
  seq: number;
}

export interface Prepared {
  kind: MessageKind;
  /** The phone with spaces and dashes taken out. */
  to: string;
  /** The message as it would arrive, in each language. */
  body: { en: string; ar: string };
  /** A demo file reference (never a web address), or null. */
  link: string | null;
  passwordRule: PasswordRuleId | null;
  reference: string;
}

/** Why a message is refused: stable codes, never free text. */
export type MessageCode =
  | "MSG_NOT_CONNECTED" | "MSG_PHONE_FORMAT" | "MSG_PHONE_NOT_DEMO"
  | "MSG_PARAM_MISSING" | "MSG_PARAM_UNKNOWN" | "MSG_PARAM_AMOUNT"
  | "MSG_PARAM_EMPTY" | "MSG_SEQ_INVALID";

export type PrepareResult =
  | { ok: true; prepared: Prepared }
  | { ok: false; code: MessageCode };

export interface SendRecord {
  reference: string;
  state: "queued";
  channel: MessageChannelId;
  simulated: boolean;
}

/** Where a delivery stands. `failed` always carries a reason code. */
export type DeliveryState = "queued" | "delivered" | "failed";

export type DeliveryReason = "" | "demo-unreachable" | "not-connected";

export interface DeliveryStatus {
  reference: string;
  state: DeliveryState;
  reason: DeliveryReason;
}

/** The port. Four calls, no cancel and no credential. */
export interface MessagingChannel {
  describe(): MessageChannelDescription;
  prepare(i: MessageIntent): PrepareResult;
  send(p: Prepared): SendRecord;
  status(r: SendRecord, p: Prepared): DeliveryStatus;
}
