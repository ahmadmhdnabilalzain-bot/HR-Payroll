/**
 * Pure views of the outgoing list: each invoice's status in plain words,
 * the reason words of a refusal, and the bridge between the kept slice
 * and the provider's store. Nothing here reads a clock or the network.
 */
import { readyReasons } from "./exchange";
import {
  demoProvider,
  newDemoStore,
  type DemoRecord,
  type DemoStore,
} from "./provider";
import type { ExchangeInvoice, MessageEvent, PollState } from "./model";
import type { WordKey } from "./words";

/** One message event, with who asked for it. */
export interface EinvxEvent extends MessageEvent {
  by: string;
}

/** The part of the demo state this module keeps (plain data only). */
export interface EinvxKept {
  einvxSent: Record<string, string>;
  einvxRefs: Record<string, DemoRecord>;
  einvxSeq: number;
  einvxLog: readonly EinvxEvent[];
}

/** An invoice's status on the outgoing list. */
export type RowStatus =
  | { kind: "prepared"; reasons: readonly string[] }
  | { kind: "sent" }
  | { kind: "accepted" }
  | { kind: "rejected"; reasons: readonly string[] };

/** The status a poll has reached, in the list's words. */
export function statusOfPoll(p: PollState): RowStatus {
  if (p.state === "queued") return { kind: "sent" };
  if (p.state === "accepted-for-exchange") return { kind: "accepted" };
  return { kind: "rejected", reasons: p.reasons };
}

/** The status of one invoice: prepared until it has a ref. */
export function rowStatus(inv: ExchangeInvoice, kept: EinvxKept): RowStatus {
  const ref = kept.einvxSent[inv.number];
  const rec = ref === undefined ? undefined : kept.einvxRefs[ref];
  if (rec === undefined) {
    return { kind: "prepared", reasons: readyReasons(inv) };
  }
  return statusOfPoll(rec.last);
}

/** The ref an invoice was last sent under, or null. */
export function refOf(number: string, kept: EinvxKept): string | null {
  return kept.einvxSent[number] ?? null;
}

/** An invoice's total: net plus tax of every line, in whole fils. */
export function totalOf(inv: ExchangeInvoice): number {
  return inv.lines.reduce((a, l) => a + l.net + (l.vat ?? 0), 0);
}

/** The plain words for each reason code the demo gives. */
const REASON: Readonly<Record<string, WordKey>> = {
  "buyer-trn-format": "reasonTrnFormat",
  "buyer-trn-missing": "reasonTrnMissing",
  "line-net-invalid": "reasonLineNet",
  "amount-not-whole-fils": "reasonWhole",
  "already-sent": "alreadySent",
  "not-queued": "reasonNotQueued",
  "not-rejected": "notRejected",
  "not-sent": "notSent",
  "unknown-ref": "reasonUnknownRef",
  "switch-off": "switchOff",
};

/** The word key for one reason code (a fallback when it is not listed). */
export function reasonKey(code: string): WordKey {
  return REASON[code] ?? "reasonOther";
}

/** The word key for the outcome of one log event. */
export function outcomeKey(e: MessageEvent): WordKey {
  switch (e.outcome) {
    case "queued": return "queued";
    case "accepted-for-exchange": return "acceptedForExchange";
    case "rejected": return "rejected";
    case "duplicate": return "alreadySent";
    case "not-ready": return "notReady";
    case "not-rejected": return "notRejected";
    case "switch-off": return "switchOff";
    default: return "refusedGeneric";
  }
}

/** The word key for the kind of one log event. */
export function kindKey(e: MessageEvent): WordKey {
  switch (e.kind) {
    case "send": return "kindSend";
    case "resend": return "kindResend";
    case "status": return "kindStatus";
    case "retry": return "kindRetry";
    case "refusal": return "kindRefusal";
    default: return "kindOther";
  }
}

/**
 * The provider's store, built from the kept slice. The provider works
 * on Maps; the slice keeps plain objects, so each change rebuilds the
 * store, runs the provider, and keeps the result as plain objects again.
 */
export function storeFrom(kept: EinvxKept, on: boolean): DemoStore {
  const store = newDemoStore({ enabled: on });
  store.seq = kept.einvxSeq;
  for (const [k, v] of Object.entries(kept.einvxSent)) store.sent.set(k, v);
  for (const [k, v] of Object.entries(kept.einvxRefs)) {
    store.refs.set(k, { ...v });
  }
  store.log = kept.einvxLog;
  return store;
}

/** The provider for a store: the Demo connector. */
export function connectorOf(store: DemoStore) {
  return demoProvider(store);
}
