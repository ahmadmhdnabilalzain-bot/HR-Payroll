import { demoChannel } from "./demo";
import type {
  MessageChannelDescription,
  MessagingChannel,
  MessagingSetting,
} from "./types";

/**
 * The channel a setting names. A real messaging app is not connected:
 * it refuses every message with `MSG_NOT_CONNECTED` until a transport
 * is written to this port, with its secret kept by name elsewhere.
 */
const NOT_CONNECTED: MessageChannelDescription = { id: "messaging-app",
  simulated: false, labelKey: "channel.app.label",
  helpKey: "channel.app.help" };

const notConnected = (): MessagingChannel => ({
  describe: () => NOT_CONNECTED,
  prepare: () => ({ ok: false, code: "MSG_NOT_CONNECTED" }),
  send: (p) => ({ reference: p.reference, state: "queued",
    channel: "messaging-app", simulated: false }),
  status: (r) => ({ reference: r.reference, state: "failed",
    reason: "not-connected" }),
});

export const channelOf = (s: MessagingSetting): MessagingChannel =>
  s.id === "demo" ? demoChannel(s) : notConnected();

export const DEFAULT_MESSAGING: MessagingSetting = { id: "demo",
  unreachable: ["0000"], notices: { "payslip-ready": true,
    "pay-paid": true, "leave-booked": true, "leave-declined": true } };
