import type {
  NcChannelDescription,
  NcChannelId,
  NcKind,
  NcStatus,
} from "./types";
import { NC_CHANNEL_IDS } from "./types";

/**
 * The four Demo connectors. Each one names an exact label, is simulated,
 * and takes only the kinds its medium can carry. Chat tools never carry
 * the protected payslip link; SMS carries no reply menu, so it is never
 * asked to take a sign-off request.
 */
export const NC_CHANNELS: Readonly<Record<NcChannelId, NcChannelDescription>> =
  {
    "chat-tool-a": { id: "chat-tool-a", name: "Chat tool A", kind: "chat",
      simulated: true },
    "chat-tool-b": { id: "chat-tool-b", name: "Chat tool B", kind: "chat",
      simulated: true },
    "messaging-app-demo": { id: "messaging-app-demo",
      name: "Messaging app (Demo connector)", kind: "messaging",
      simulated: true },
    "sms-demo": { id: "sms-demo", name: "SMS (Demo connector)",
      kind: "sms", simulated: true },
  };

export const NC_CHANNEL_LIST: readonly NcChannelDescription[] =
  NC_CHANNEL_IDS.map((id) => NC_CHANNELS[id]);

/** True when the connector is a chat tool. */
export const isChat = (id: NcChannelId): boolean =>
  NC_CHANNELS[id].kind === "chat";

/** Whether a connector takes a kind at all. */
export function acceptsKind(id: NcChannelId, k: NcKind): boolean {
  if (k === "payslip-ready") return id === "messaging-app-demo";
  if (id === "sms-demo" && (k === "signoff-request" ||
    k === "signoff-reminder")) return false;
  return true;
}

/** A sign-off reply may come back only from a connector with a menu. */
export const canReplyFrom = (id: NcChannelId): boolean =>
  id !== "sms-demo";

/** The demo's rule: a listed last four fail, all else are delivered. */
export const NC_UNREACHABLE_TAILS: readonly string[] = ["0000"];

export function statusOf(reference: string, tail: string): NcStatus {
  const out = NC_UNREACHABLE_TAILS.includes(tail);
  return { reference, state: out ? "failed" : "delivered",
    reason: out ? "demo-unreachable" : "" };
}
