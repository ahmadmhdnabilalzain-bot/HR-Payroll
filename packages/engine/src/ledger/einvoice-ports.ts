import { EngineError } from "../errors";
import {
  NO_DICTIONARY,
  type EInvoiceDictionary,
  type EInvoiceDocument,
} from "./einvoice-dictionary";

/**
 * The two ports of e-invoicing (spec 3.16, slice F), pure. The product
 * integrates with an accredited service provider and never becomes one;
 * no provider is chosen, so only a null and a fake implementation ship.
 */

/** Maps our canonical document to XML. The default refuses to. */
export type EmitResult =
  | { ok: true; xml: string; dictionaryVersion: string }
  | { ok: false; code: "UNVALIDATED"; dictionaryVersion: string };

export interface EInvoiceMapper {
  readonly dictionaryVersion: string;
  emit(doc: EInvoiceDocument): EmitResult;
}

/**
 * The shipped mapper refuses to emit XML whatever it is given, and every
 * document stays `unvalidated`: there is no XML writer and no
 * dictionary. A real mapper is a later build on a loaded dictionary.
 */
export function mapperFor(d: EInvoiceDictionary = NO_DICTIONARY)
  : EInvoiceMapper {
  return {
    dictionaryVersion: d.version,
    emit: () => ({ ok: false, code: "UNVALIDATED",
      dictionaryVersion: d.version }),
  };
}
export const NULL_MAPPER: EInvoiceMapper = mapperFor(NO_DICTIONARY);

/**
 * The provider port. The method names and result shapes follow Plan 12's
 * `EInvoiceProvider`, so the two become one when Plan 12 lands (keep
 * Plan 12's and alias this one to it).
 */
export interface ParticipantRef { scheme: string; id: string }

export interface OutboundEnvelope {
  /** "<einvoiceId>:<revision>": a retry of one revision dedupes. */
  idempotencyKey: string;
  sender: ParticipantRef;
  receiver: ParticipantRef;
  document: EInvoiceDocument;
}

export type SendResult =
  | { kind: "accepted"; messageId: string; taxDataReported: boolean | null }
  | { kind: "rejected"; errors: { code: string; message: string }[] }
  | { kind: "unavailable" };

export interface InboundMessage {
  messageId: string;
  receivedAt: string;
  payload: unknown;
}

export interface AspConnector {
  readonly name: string;
  send(e: OutboundEnvelope): Promise<SendResult>;
  fetchInbound(receiver: ParticipantRef, cursor: string | null,
    limit: number): Promise<{ messages: InboundMessage[];
    cursor: string | null }>;
  status(sender: ParticipantRef, messageId: string):
    Promise<{ taxDataReported: boolean | null }>;
}

/** No provider chosen: nothing is sent and nothing is fetched. */
export const NULL_CONNECTOR: AspConnector = {
  name: "null",
  send: async () => ({ kind: "unavailable" }),
  fetchInbound: async () => ({ messages: [], cursor: null }),
  status: async () => ({ taxDataReported: null }),
};

/** A test double: records what it is sent, dedupes on the key. */
export class FakeAspConnector implements AspConnector {
  readonly name = "fake";
  readonly sent: OutboundEnvelope[] = [];
  readonly inbox: InboundMessage[] = [];
  private readonly byKey = new Map<string, string>();

  async send(e: OutboundEnvelope): Promise<SendResult> {
    const known = this.byKey.get(e.idempotencyKey);
    if (known !== undefined) {
      return { kind: "accepted", messageId: known, taxDataReported: null };
    }
    const messageId = `fake-${this.sent.length + 1}`;
    this.sent.push(e);
    this.byKey.set(e.idempotencyKey, messageId);
    return { kind: "accepted", messageId, taxDataReported: null };
  }

  async fetchInbound(_r: ParticipantRef, cursor: string | null,
    limit: number) {
    const from = cursor === null ? 0 : Number(cursor);
    const messages = this.inbox.slice(from, from + limit);
    const next = from + messages.length;
    return { messages, cursor: next >= this.inbox.length ? null
      : String(next) };
  }

  async status() {
    return { taxDataReported: null };
  }
}

/**
 * An issued document is never edited: the only correction is a credit
 * note (spec 3.16). A draft may still be changed.
 */
export type Correction = { action: "edit" } | { action: "credit-note" };

export function planCorrection(status: "draft" | "issued"): Correction {
  return status === "draft" ? { action: "edit" }
    : { action: "credit-note" };
}

export function assertEditable(status: "draft" | "issued"): void {
  if (status === "issued") {
    throw new EngineError("EINVOICE_ISSUED_IMMUTABLE",
      "An issued document is corrected by a credit note, never edited");
  }
}
