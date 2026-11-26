import type { EInvoiceCanonical } from "@payroll/contract";
import { ApiError } from "../http/errors";

/**
 * The accredited service provider port (Ruling 23). The product is
 * never a provider: it hands the canonical JSON to one, which maps and
 * validates it. Only a null provider and a fake (tests) ship.
 */
export interface ParticipantRef { scheme: string; id: string }

export interface OutboundEnvelope {
  /** "<einvoiceId>:<revision>": a retry of one revision dedupes. */
  idempotencyKey: string;
  sender: ParticipantRef;
  receiver: ParticipantRef;
  document: EInvoiceCanonical;
}

export type SendResult =
  | { kind: "accepted"; messageId: string;
      taxDataReported: boolean | null }
  | { kind: "rejected"; errors: { code: string; message: string }[] }
  | { kind: "unavailable" };

export interface InboundMessage {
  messageId: string;
  receivedAt: string;
  payload: unknown;
}

export interface EInvoiceProvider {
  readonly name: string;
  send(e: OutboundEnvelope): Promise<SendResult>;
  /** At most `limit` messages after `cursor`, and the next cursor. */
  fetchInbound(receiver: ParticipantRef, cursor: string | null,
    limit: number):
    Promise<{ messages: InboundMessage[]; cursor: string | null }>;
  status(sender: ParticipantRef, messageId: string):
    Promise<{ taxDataReported: boolean | null }>;
}

/** Product default: messages taken per sync (the VAT lock is held). */
export const INBOUND_PER_SYNC = 200;

/** Product default, not law: the largest received payload accepted. */
export const INBOUND_MAX_BYTES = 1_048_576;

const refuse = (): never => {
  throw new ApiError("PROVIDER_NOT_CONFIGURED");
};

/** No provider chosen yet: every call is a 409. */
export const nullProvider: EInvoiceProvider = {
  name: "null",
  send: async () => refuse(),
  fetchInbound: async () => refuse(),
  status: async () => refuse(),
};
