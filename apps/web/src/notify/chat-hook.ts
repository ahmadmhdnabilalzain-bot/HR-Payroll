/**
 * The chat channel hook (PLT-012 style cards come later). It names the
 * one interface a chat connector implements, and holds the registry of
 * connectors. None is built into this demo: the registry is empty, so
 * the channel reports "not connected" and nothing is sent by chat.
 * Pure: no network, no clock, no credential.
 */
import type { MessagingChannel } from "./port";

export interface ChatConnector extends MessagingChannel {
  /** Shown on screen with a Demo label, e.g. "Demo connector". */
  readonly label: string;
}

/** The connectors that have plugged in. Empty by default. */
export const CHAT_CONNECTORS: readonly ChatConnector[] = [];

export interface ChatStatus {
  state: "not-connected" | "connected";
  count: number;
}

/** The chat channel's status from the registry (not connected if empty). */
export function chatStatus(
  connectors: readonly ChatConnector[] = CHAT_CONNECTORS,
): ChatStatus {
  return connectors.length === 0
    ? { state: "not-connected", count: 0 }
    : { state: "connected", count: connectors.length };
}
