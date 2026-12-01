/**
 * The DEMO PROVIDER. Nothing is sent anywhere and there is no network:
 * every record is kept in the DemoStore the caller passes in.
 */
import {
  appendLog,
  eventOf,
  isOff,
  outcomeAfterPoll,
  readyReasons,
  refFor,
  takeBatch,
} from "./exchange";
import {
  EXCHANGE_DEFAULT,
  type Envelope,
  type ExchangeConfig,
  type IncomingInvoice,
  type MessageEvent,
  type PollState,
  type SendResult,
  type StatusResult,
} from "./model";

export interface ExchangeProvider {
  readonly id: "demo-provider";
  readonly label: "Demo provider";
  send(envelope: Envelope): SendResult;
  status(ref: string, at: string): StatusResult;
  receive(clockIso: string): IncomingInvoice[];
}

/** One ref the demo has handed out. */
export interface DemoRecord {
  ref: string;
  invoiceNumber: string;
  polls: number;
  last: PollState;
}

/** The demo's memory. Passed in by the caller; no module-level state. */
export interface DemoStore {
  cfg: ExchangeConfig;
  seq: number;
  /** Invoice number to ref, for every invoice sent. */
  sent: Map<string, string>;
  refs: Map<string, DemoRecord>;
  received: Set<string>;
  feedCursor: number;
  /** Replaced, never edited, on each append. */
  log: readonly MessageEvent[];
}

export function newDemoStore(
  cfg: ExchangeConfig = EXCHANGE_DEFAULT): DemoStore {
  return { cfg, seq: 0, sent: new Map(), refs: new Map(),
    received: new Set(), feedCursor: 0, log: [] };
}

/** The fictional feed the demo delivers, in this order. */
export const DEMO_FEED: readonly IncomingInvoice[] = [
  { number: "INC-0001", supplierName: "Sample Supplier One LLC",
    issueDate: "2026-11-20",
    lines: [{ description: "Printer paper, 10 reams", net: 52000,
      vat: 2600 }] },
  { number: "INC-0002", supplierName: "Sample Supplier Two LLC",
    issueDate: "2026-11-24",
    lines: [{ description: "Courier, 3 parcels", net: 18750, vat: 937 },
      { description: "Packing material", net: 4200, vat: 210 }] },
  { number: "INC-0001", supplierName: "Sample Supplier One LLC",
    issueDate: "2026-11-20",
    lines: [{ description: "Printer paper, 10 reams", net: 52000,
      vat: 2600 }] },
  { number: "INC-0003", supplierName: "Sample Supplier Three LLC",
    issueDate: "2026-11-28",
    lines: [{ description: "Desk lamps, 4", net: 36000, vat: 1800 }] },
];

const BATCH = 2;

function record(store: DemoStore, e: MessageEvent): void {
  store.log = appendLog(store.log, e);
}

function refuseSend(store: DemoStore, at: string,
  outcome: "duplicate" | "not-ready" | "not-rejected",
  reasons: readonly string[], invoiceNumber: string): SendResult {
  record(store, eventOf({ at, kind: "refusal", outcome, reasons,
    invoiceNumber }));
  return { outcome, reasons };
}

function refuseStatus(store: DemoStore, at: string, ref: string,
  reason: string, invoiceNumber?: string): StatusResult {
  record(store, eventOf({ at, kind: "refusal", outcome: "refused",
    reasons: [reason], ref, invoiceNumber }));
  return { state: "refused", reasons: [reason] };
}

function send(store: DemoStore, env: Envelope): SendResult {
  const { invoice: inv, at } = env;
  if (isOff(store.cfg)) return { outcome: "switch-off",
    reasons: ["switch-off"] };
  if (store.sent.has(inv.number)) {
    return refuseSend(store, at, "duplicate", ["already-sent"], inv.number);
  }
  const why = readyReasons(inv);
  if (why.length > 0) return refuseSend(store, at, "not-ready", why,
    inv.number);
  store.seq += 1;
  const ref = refFor(store.seq);
  store.sent.set(inv.number, ref);
  store.refs.set(ref, { ref, invoiceNumber: inv.number, polls: 0,
    last: { state: "queued" } });
  record(store, eventOf({ at, kind: "send", outcome: "queued", reasons: [],
    ref, invoiceNumber: inv.number }));
  return { outcome: "queued", ref };
}

function poll(store: DemoStore, rec: DemoRecord, at: string,
  kind: "status" | "retry"): StatusResult {
  rec.polls += 1;
  const res = outcomeAfterPoll(rec.invoiceNumber, rec.polls);
  rec.last = res;
  record(store, eventOf({ at, kind, outcome: res.state,
    reasons: res.state === "rejected" ? res.reasons : [], ref: rec.ref,
    invoiceNumber: rec.invoiceNumber }));
  return res;
}

/**
 * Sends an invoice again, and only one the demo has rejected. A new ref
 * is handed out; the rejected ref stays in the log. An invoice that is
 * queued or accepted is refused: a sent invoice is never re-sent.
 */
export function resend(store: DemoStore, env: Envelope): SendResult {
  const { invoice: inv, at } = env;
  if (isOff(store.cfg)) return { outcome: "switch-off",
    reasons: ["switch-off"] };
  const ref = store.sent.get(inv.number);
  const rec = ref === undefined ? undefined : store.refs.get(ref);
  if (rec === undefined) {
    return refuseSend(store, at, "not-rejected", ["not-sent"], inv.number);
  }
  if (rec.last.state !== "rejected") {
    return refuseSend(store, at, "not-rejected", ["not-rejected"],
      inv.number);
  }
  const why = readyReasons(inv);
  if (why.length > 0) return refuseSend(store, at, "not-ready", why,
    inv.number);
  store.seq += 1;
  const next = refFor(store.seq);
  store.sent.set(inv.number, next);
  store.refs.set(next, { ref: next, invoiceNumber: inv.number, polls: 0,
    last: { state: "queued" } });
  record(store, eventOf({ at, kind: "resend", outcome: "queued", reasons: [],
    ref: next, invoiceNumber: inv.number }));
  return { outcome: "queued", ref: next };
}

function status(store: DemoStore, ref: string, at: string): StatusResult {
  if (isOff(store.cfg)) return { state: "refused", reasons: ["switch-off"] };
  const rec = store.refs.get(ref);
  if (rec === undefined) return refuseStatus(store, at, ref, "unknown-ref");
  return poll(store, rec, at, "status");
}

/**
 * Re-polls a queued ref only. It never sends anything: the sent map and
 * the sequence are not touched.
 */
export function retry(store: DemoStore, ref: string, at: string): StatusResult {
  if (isOff(store.cfg)) return { state: "refused", reasons: ["switch-off"] };
  const rec = store.refs.get(ref);
  if (rec === undefined) return refuseStatus(store, at, ref, "unknown-ref");
  if (rec.last.state !== "queued") {
    return refuseStatus(store, at, ref, "not-queued", rec.invoiceNumber);
  }
  return poll(store, rec, at, "retry");
}

function receive(store: DemoStore, at: string): IncomingInvoice[] {
  if (isOff(store.cfg)) return [];
  const batch = takeBatch(DEMO_FEED, store.feedCursor, BATCH);
  store.feedCursor = batch.next;
  if (batch.items.length === 0) {
    record(store, eventOf({ at, kind: "receive", outcome: "none",
      reasons: [] }));
    return [];
  }
  const out: IncomingInvoice[] = [];
  for (const inc of batch.items) {
    if (store.received.has(inc.number)) {
      record(store, eventOf({ at, kind: "receive", outcome: "skipped",
        reasons: ["already-received"], invoiceNumber: inc.number }));
      continue;
    }
    store.received.add(inc.number);
    out.push(inc);
    record(store, eventOf({ at, kind: "receive", outcome: "received",
      reasons: [], invoiceNumber: inc.number }));
  }
  return out;
}

/** The Demo provider over one store. */
export function demoProvider(store: DemoStore): ExchangeProvider {
  return {
    id: "demo-provider",
    label: "Demo provider",
    send: (env) => send(store, env),
    status: (ref, at) => status(store, ref, at),
    receive: (clockIso) => receive(store, clockIso),
  };
}
