import type { MessageKey } from "../i18n/t";
import type {
  NcChannelId,
  NcCode,
  NcConsentState,
  NcKind,
} from "@payroll/engine";

/** Catalogue keys for the values a rule or a kind gives back. */
export const chKey = (id: NcChannelId): MessageKey => ({
  "chat-tool-a": "noticeChannels.ch.chatA",
  "chat-tool-b": "noticeChannels.ch.chatB",
  "messaging-app-demo": "noticeChannels.ch.app",
  "sms-demo": "noticeChannels.ch.sms",
} as Record<NcChannelId, MessageKey>)[id];

export const kindKey = (k: NcKind): MessageKey =>
  `noticeChannels.k.${k}` as MessageKey;

export const whyKey = (c: NcCode): MessageKey =>
  `noticeChannels.why.${c}` as MessageKey;

export const helpKey = (id: NcChannelId): MessageKey => id === "sms-demo"
  ? "noticeChannels.chHelp.sms"
  : id === "messaging-app-demo" ? "noticeChannels.chHelp.app"
    : "noticeChannels.chHelp.chat";

export const seatKey = (s: "hr" | "finance" | "gm"): MessageKey =>
  `noticeChannels.seat.${s}` as MessageKey;

export const stateKey = (s: "queued" | "held" | "delivered" | "failed")
  : MessageKey => `noticeChannels.st.${s}` as MessageKey;

export const consentKey = (s: NcConsentState): MessageKey =>
  `noticeChannels.cs.${s}` as MessageKey;
