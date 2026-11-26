import type {
  EInvoiceProvider,
  InboundMessage,
  OutboundEnvelope,
  ParticipantRef,
  SendResult,
} from "./provider";

const keyOf = (r: ParticipantRef) => `${r.scheme}:${r.id}`;

/**
 * Test double of an accredited provider. Every send is recorded; a
 * repeated idempotency key returns the first result with no new
 * message id, like a real idempotent provider.
 */
export class FakeEInvoiceProvider implements EInvoiceProvider {
  readonly name = "fake";
  readonly sent: OutboundEnvelope[] = [];
  /** Results to give, in order; default accepted "fake-<n>". */
  script: SendResult[] = [];
  readonly inbox = new Map<string, InboundMessage[]>();
  reported: boolean | null = null;
  /** Test hook: the next cursor returned, whatever the inbox. */
  cursorOverride: unknown = undefined;
  /** Test hook: the next `messages` value returned, whatever the inbox. */
  messagesOverride: unknown = undefined;
  /** Test hook: the next status() answer, whatever `reported` says. */
  statusOverride: unknown = undefined;
  private readonly byKey = new Map<string, SendResult>();
  private n = 0;

  async send(e: OutboundEnvelope): Promise<SendResult> {
    this.sent.push(e);
    const prior = this.byKey.get(e.idempotencyKey);
    if (prior !== undefined) return prior;
    const next = this.script.shift() ?? { kind: "accepted",
      messageId: `fake-${++this.n}`, taxDataReported: null };
    if (next.kind !== "unavailable") this.byKey.set(e.idempotencyKey, next);
    return next;
  }

  async fetchInbound(receiver: ParticipantRef, cursor: string | null,
    limit: number) {
    const list = this.inbox.get(keyOf(receiver)) ?? [];
    const from = cursor === null ? 0 : Number(cursor);
    const messages = list.slice(from, from + limit);
    const next = this.cursorOverride !== undefined ? this.cursorOverride
      : String(from + messages.length);
    const given = this.messagesOverride !== undefined
      ? this.messagesOverride : messages;
    return { messages: given as InboundMessage[],
      cursor: next as string | null };
  }

  async status(_sender: ParticipantRef, _messageId: string) {
    if (this.statusOverride !== undefined) {
      return this.statusOverride as { taxDataReported: boolean | null };
    }
    return { taxDataReported: this.reported };
  }

  deliver(receiver: ParticipantRef, m: InboundMessage): void {
    const k = keyOf(receiver);
    this.inbox.set(k, [...(this.inbox.get(k) ?? []), m]);
  }

  deliverTwice(receiver: ParticipantRef, m: InboundMessage): void {
    this.deliver(receiver, m);
    this.deliver(receiver, m);
  }
}
