/**
 * The messaging channel port, as the security-platform build uses it
 * (PLT-007 e-mail, PLT-012 Teams and Slack cards). The name and the
 * four calls (describe, prepare, send, status) are the ones task 10
 * (build-platform) defines in packages/engine/src/messaging/types.ts;
 * that file is not on this branch yet, so the interface is repeated
 * here in the address-neutral form (`to` is an address, not only a
 * phone) and the controller reconciles the two at merge: this file
 * should then re-export the engine's types, widening `to`.
 *
 * Types only: no network, no clock, no randomness, no credential. A
 * channel here is always a labelled demo; nothing is sent to anyone.
 */
export type NotifyChannelId = "demo-mailbox" | "demo-webhook";

export interface MessageChannelDescription {
  id: NotifyChannelId;
  /** True: nothing real is reached; no screen may read it as a link. */
  simulated: boolean;
  labelKey: string;
  helpKey: string;
}

export interface MessageIntent {
  /** A template id of the channel's own kind. */
  kind: string;
  /** Mailbox address or demo webhook name, as typed by its owner. */
  to: string;
  params: Readonly<Record<string, string>>;
  language: "en" | "ar";
  /** Delivery number made by the caller, never by a clock. */
  seq: number;
}

export interface Prepared {
  kind: string;
  to: string;
  subject: { en: string; ar: string };
  body: { en: string; ar: string };
  reference: string;
}

export type PrepareResult =
  | { ok: true; prepared: Prepared }
  | { ok: false; code: string };

export interface SendRecord {
  reference: string;
  state: "queued";
  channel: NotifyChannelId;
  simulated: boolean;
}

export type DeliveryState = "queued" | "delivered" | "failed";

export interface DeliveryStatus {
  reference: string;
  state: DeliveryState;
  reason: string;
}

/** The port. Four calls, no cancel and no credential. */
export interface MessagingChannel {
  describe(): MessageChannelDescription;
  prepare(i: MessageIntent): PrepareResult;
  send(p: Prepared): SendRecord;
  status(r: SendRecord, p: Prepared): DeliveryStatus;
}
