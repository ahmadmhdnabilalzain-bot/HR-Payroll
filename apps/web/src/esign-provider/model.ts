import type { Envelope, ProviderState } from "@payroll/engine";
import type { EpEvent } from "./state";

/**
 * Read-only views of the signature provider log. Nothing here writes.
 * The switch is off until a setting entry turns it on.
 */
export type SendEvent = Extract<EpEvent, { kind: "send" }>;
export type ReadEvent = Extract<EpEvent, { kind: "read" }>;
export type SignedEvent = Extract<EpEvent, { kind: "signed" }>;

export function settingOf(log: readonly EpEvent[]): { enabled: boolean } {
  let enabled = false;
  for (const e of log) if (e.kind === "setting") enabled = e.enabled;
  return { enabled };
}

/** Every send for one document, oldest first (none is removed). */
export const sendsOf = (log: readonly EpEvent[], docId: string)
  : SendEvent[] => log.filter((e): e is SendEvent => e.kind === "send" &&
    e.docId === docId);

/** The newest send for a document, or null: the one that stands. */
export const latestSend = (log: readonly EpEvent[], docId: string)
  : SendEvent | null => sendsOf(log, docId).at(-1) ?? null;

/** Documents with at least one send, in the order first sent. */
export function docIdsSent(log: readonly EpEvent[]): string[] {
  const out: string[] = [];
  for (const e of log) {
    if (e.kind === "send" && !out.includes(e.docId)) out.push(e.docId);
  }
  return out;
}

/** The envelope a provider send made, or null. */
export function envelopeOf(log: readonly EpEvent[], envelopeId: string)
  : Envelope | null {
  for (const e of log) {
    if (e.kind === "send" && e.envelope?.envelopeId === envelopeId) {
      return e.envelope;
    }
  }
  return null;
}

/** The send entry that made an envelope. */
export function sendOf(log: readonly EpEvent[], envelopeId: string)
  : SendEvent | null {
  return log.find((e): e is SendEvent => e.kind === "send" &&
    e.envelope?.envelopeId === envelopeId) ?? null;
}

export const readsOf = (log: readonly EpEvent[], envelopeId: string)
  : number => {
  let n = 0;
  for (const e of log) {
    if (e.kind === "read" && e.envelopeId === envelopeId) n = e.reads;
  }
  return n;
};

/** Where an envelope stands: the last read, or sent before any read. */
export function stateOf(log: readonly EpEvent[], envelopeId: string)
  : ProviderState {
  let st: ProviderState = "sent";
  for (const e of log) {
    if (e.kind === "read" && e.envelopeId === envelopeId) st = e.state;
  }
  return st;
}

/** When the envelope last changed: its last read, or its send. */
export function changedOf(log: readonly EpEvent[], envelopeId: string)
  : { on: string; time: string } | null {
  let at: { on: string; time: string } | null = null;
  const sent = sendOf(log, envelopeId);
  if (sent !== null) at = { on: sent.on, time: sent.time };
  for (const e of log) {
    if (e.kind === "read" && e.envelopeId === envelopeId) {
      at = { on: e.on, time: e.time };
    }
  }
  return at;
}

export const signedOf = (log: readonly EpEvent[], envelopeId: string)
  : SignedEvent | null => log.find((e): e is SignedEvent =>
    e.kind === "signed" && e.envelopeId === envelopeId) ?? null;

/**
 * Documents out for signature: the newest send of each document went to
 * the provider and its envelope is not signed yet.
 */
export function outForSignature(log: readonly EpEvent[]): string[] {
  return docIdsSent(log).filter((id) => {
    const last = latestSend(log, id);
    const env = last?.envelope ?? null;
    return env !== null && stateOf(log, env.envelopeId) !== "signed";
  });
}
