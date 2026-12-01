import type { MessageKind } from "../messaging/types";

/**
 * Notices to chat tools and messaging apps (the notice channels). This
 * file holds types and constants only: no network, no clock, no
 * randomness. Every connector here is a Demo connector: it produces
 * fictional traffic and reaches nothing real.
 *
 * Names are prefixed `Nc` so they never clash with the messaging
 * channel's exports, which the same barrel carries.
 */

/** The four Demo connectors, by id. */
export type NcChannelId = "chat-tool-a" | "chat-tool-b" |
  "messaging-app-demo" | "sms-demo";

export const NC_CHANNEL_IDS: readonly NcChannelId[] = ["chat-tool-a",
  "chat-tool-b", "messaging-app-demo", "sms-demo"];

export type NcChannelKind = "chat" | "messaging" | "sms";

export interface NcChannelDescription {
  id: NcChannelId;
  /** The exact label a screen shows in English. */
  name: string;
  kind: NcChannelKind;
  /** Always true: nothing real is reached. */
  simulated: true;
}

/**
 * What is sent. The messaging channel's kinds, plus the chat-specific
 * kinds: a leave reminder and the sign-off request and reminder.
 */
export type NcKind = MessageKind | "leave-reminder" | "signoff-request"
  | "signoff-reminder";

export const NC_KINDS: readonly NcKind[] = ["payslip-ready", "pay-paid",
  "leave-booked", "leave-declined", "decision-request", "leave-reminder",
  "signoff-request", "signoff-reminder", "test-notice"];

/** The kinds that carry a reply menu (1 sign off, 2 decline). */
export const NC_SIGNOFF_KINDS: readonly NcKind[] = ["signoff-request",
  "signoff-reminder"];

/** A routing table: the one channel each kind goes to. */
export type NcRoutes = Readonly<Record<NcKind, NcChannelId>>;

/** A quiet window in the company's clock (UAE time), "HH:MM" each. */
export interface NcQuiet {
  from: string;
  to: string;
}

/** The company's routing and quiet hours. The company switch is the
 * feature switch (apps/web feature-switch), never a field here. */
export interface NcSetting {
  routes: NcRoutes;
  quiet: NcQuiet;
}

/** Stable codes: never free text. */
export type NcCode =
  | "NC_OFF" | "NC_NOT_YOURS" | "NC_CHANNEL_REFUSED" | "NC_NOT_ROUTED"
  | "NC_ADDRESS_FORMAT" | "NC_ADDRESS_NOT_DEMO" | "NC_ALREADY_ON"
  | "NC_NOT_PENDING" | "NC_NOT_OPTED_IN" | "NC_CONFIRM_MISMATCH"
  | "NC_CONSENT_VERSION" | "NC_SEQ" | "NC_PARAM_UNKNOWN" | "NC_PARAM_MISSING"
  | "NC_PARAM_EMPTY" | "NC_BODY_AMOUNT" | "NC_REPLY_UNKNOWN" | "NC_NO_REQUEST"
  | "NC_NOT_WAITING" | "NC_NOT_NEXT" | "NC_WRONG_SEAT" | "NC_SAME_PERSON"
  | "NC_OWN_REQUEST" | "NC_NOT_RECIPIENT" | "NC_ROLE" | "NC_QUIET_FORMAT"
  | "NC_NOTHING_DUE";

export type NcPrepareResult =
  | { ok: true; prepared: NcPrepared }
  | { ok: false; code: NcCode };

/** What the caller asks a connector to prepare. */
export interface NcIntent {
  kind: NcKind;
  channel: NcChannelId;
  /** The address as typed by its owner (a demo number or a chat id). */
  to: string;
  params: Readonly<Record<string, string>>;
  /** The delivery number, made by the caller, never by a clock. */
  seq: number;
}

export interface NcPrepared {
  kind: NcKind;
  channel: NcChannelId;
  /** The address with spaces and dashes taken out. */
  to: string;
  /** Who it is for, with the last four digits only. */
  recipient: string;
  body: { en: string; ar: string };
  /** An app link that needs sign-in (payslip-ready only), or null. */
  link: string | null;
  reference: string;
  /** The fictional wire line the Demo connector shows for the message. */
  wire: string;
}

/** Where a delivery stands. A held notice waits for its quiet window. */
export type NcDeliveryState = "queued" | "held" | "delivered" | "failed";

export type NcReason = "" | "demo-unreachable" | "held-quiet-hours";

export interface NcStatus {
  reference: string;
  state: "delivered" | "failed";
  reason: NcReason;
}

/** The consent states a person may be in, for one channel. */
export type NcConsentState = "none" | "pending" | "on" | "off";

export type NcReplyStep = "sign" | "decline";

export const NC_CONSENT_VERSION = "nc-consent-1";

/**
 * The one channel interface every connector answers, the same four calls
 * as the messaging port: describe, prepare, send, status. No cancel and no
 * credential. Built by `noticeChannelOf` in prepare.ts.
 */
export interface NoticeChannel {
  describe(): NcChannelDescription;
  prepare(i: NcIntent): NcPrepareResult;
  send(p: NcPrepared): { reference: string; state: "queued" };
  status(p: NcPrepared): NcStatus;
}
