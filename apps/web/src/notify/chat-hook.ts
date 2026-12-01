/**
 * The chat channel hook (PLT-012 style cards come later). It names the
 * one interface a chat connector implements, and holds the registry of
 * connectors. None is built into this demo: the registry is empty, so
 * the channel reports "not connected" and nothing is sent by chat.
 * `demoConnector` is the labelled stand-in a real connector would
 * replace: it makes fictional traffic lines and never reaches a service.
 * Pure: no network, no clock, no credential.
 */
import { noticesDemo as en } from "../i18n/en/noticesDemo";
import { noticesDemo as ar } from "../i18n/ar/noticesDemo";
import type { MessagingChannel } from "./port";
import { fill } from "./email/templates";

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

export const DEMO_CONNECTOR_LABEL = "Demo connector";

/** One fictional line of chat traffic, in both languages. */
export interface ChatLine {
  reference: string;
  target: string;
  en: string;
  ar: string;
}

/** Fictional people, papers and dates: no real person or record. */
const SCRIPT = [
  { target: "finance-team", name: "Omar", paper: "", date: "" },
  { target: "hr-desk", name: "Layla", paper: "residence visa",
    date: "2027-01-20" },
] as const;

/**
 * Realistic fictional chat traffic for the Demo connector: a decision
 * waiting, then a paper about to expire. The reference counts from the
 * caller's number, never from a clock.
 */
export function demoChatTraffic(seq: number): ChatLine[] {
  const ref = (n: number) => `CHT-${String(n).padStart(4, "0")}`;
  const [leave, paper] = SCRIPT;
  return [
    { reference: ref(seq), target: leave.target,
      en: fill(en.chatTrafficLeave, { name: leave.name }) + " " +
        en.chatTrafficOpen,
      ar: fill(ar.chatTrafficLeave, { name: leave.name }) + " " +
        ar.chatTrafficOpen },
    { reference: ref(seq + 1), target: paper.target,
      en: fill(en.chatTrafficPapers, { name: paper.name,
        paper: paper.paper, date: paper.date }),
      ar: fill(ar.chatTrafficPapers, { name: paper.name,
        paper: paper.paper, date: paper.date }) },
  ];
}

/**
 * The Demo connector. It can describe, prepare and report, but it never
 * sends: `send` only makes a queued record marked simulated, and the
 * status is "not connected" for every record, so no line is delivered.
 */
export const demoConnector: ChatConnector = {
  label: DEMO_CONNECTOR_LABEL,
  describe: () => ({ id: "demo-webhook", simulated: true,
    labelKey: DEMO_CONNECTOR_LABEL,
    helpKey: "Nothing is sent to a real service." }),
  prepare: (i) => i.to.trim() === "" ? { ok: false, code: "no-target" }
    : { ok: true, prepared: { kind: i.kind, to: i.to.trim(),
      subject: { en: DEMO_CONNECTOR_LABEL, ar: DEMO_CONNECTOR_LABEL },
      body: { en: i.params.text ?? "", ar: i.params.text ?? "" },
      reference: `CHT-${String(i.seq).padStart(4, "0")}` } },
  send: (p) => ({ reference: p.reference, state: "queued",
    channel: "demo-webhook", simulated: true }),
  status: (r) => ({ reference: r.reference, state: "failed",
    reason: "not-connected" }),
};
