/**
 * Pure rules of the demo exchange. Values in, values out: the store
 * and the provider live in provider.ts.
 */
import type {
  DraftBill,
  EventKind,
  ExchangeConfig,
  ExchangeInvoice,
  IncomingInvoice,
  MessageEvent,
  PollState,
} from "./model";

/** Switch the exchange on or off. Returns a new config. */
export function setEnabled(cfg: ExchangeConfig, on: boolean): ExchangeConfig {
  return { ...cfg, enabled: on };
}

export function isOff(cfg: ExchangeConfig): boolean {
  return !cfg.enabled;
}

/** Why an invoice may not be sent; an empty list when it may. */
export function readyReasons(inv: ExchangeInvoice): string[] {
  const out: string[] = [];
  if (inv.buyer.trn.trim() === "") out.push("buyer-trn-missing");
  if (inv.lines.some((l) => l.net <= 0)) out.push("line-net-invalid");
  const whole = inv.lines.every((l) => Number.isSafeInteger(l.net) &&
    (l.vat === null || Number.isSafeInteger(l.vat)));
  if (!whole) out.push("amount-not-whole-fils");
  return out;
}

/** The ref for the nth send: "DP-" and a four-digit sequence. */
export function refFor(seq: number): string {
  return `DP-${String(seq).padStart(4, "0")}`;
}

/** True when the last digit is even, or when there is no digit at all. */
export function lastDigitEven(number: string): boolean {
  const m = /(\d)\D*$/.exec(number);
  return m === null || Number(m[1]) % 2 === 0;
}

/**
 * The demo's rule. An even last digit is queued on the first poll and
 * accepted from the second. An odd one is rejected on the first poll.
 */
export function outcomeAfterPoll(number: string, poll: number): PollState {
  if (!lastDigitEven(number)) {
    return { state: "rejected", reasons: ["buyer-trn-format"] };
  }
  return poll <= 1 ? { state: "queued" } : { state: "accepted-for-exchange" };
}

/** A slice of a list, and the cursor after it. */
export function takeBatch<T>(items: readonly T[], cursor: number,
  size: number): { items: T[]; next: number } {
  const end = Math.min(items.length, cursor + size);
  return { items: items.slice(cursor, end), next: end };
}

/** The supplier bill an incoming invoice becomes. Not saved anywhere. */
export function draftFromIncoming(inc: IncomingInvoice): DraftBill {
  const lines = inc.lines.map((l) => ({ ...l }));
  const totalFils = lines.reduce((a, l) => a + l.net + (l.vat ?? 0), 0);
  return { state: "draft", supplierName: inc.supplierName,
    number: inc.number, issueDate: inc.issueDate, lines, totalFils };
}

/** One message event. Optional fields are left out when not given. */
export function eventOf(f: {
  at: string;
  kind: EventKind;
  outcome: string;
  reasons: readonly string[];
  ref?: string | undefined;
  invoiceNumber?: string | undefined;
}): MessageEvent {
  const e: MessageEvent = { at: f.at, kind: f.kind, outcome: f.outcome,
    reasons: [...f.reasons] };
  if (f.ref !== undefined) e.ref = f.ref;
  if (f.invoiceNumber !== undefined) e.invoiceNumber = f.invoiceNumber;
  return e;
}

/**
 * Append one event. The old log is not changed; the new one is a copy
 * with the event at its end, and the event is frozen.
 */
export function appendLog(log: readonly MessageEvent[],
  event: MessageEvent): readonly MessageEvent[] {
  const frozen = Object.freeze({ ...event,
    reasons: Object.freeze([...event.reasons]) });
  return Object.freeze([...log, frozen]);
}
