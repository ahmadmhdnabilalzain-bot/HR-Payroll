import {
  demoProvider,
  routeFor,
  type CertificateRecord,
  type Envelope,
  type FallbackReason,
  type ProviderId,
  type ProviderState,
  type RouteChoice,
  type SendCode,
  type SignedFile,
  type SignerLine,
} from "@payroll/engine";
import type { FeatureOn } from "../feature-switch/mirror";
import {
  envelopeOf,
  readsOf,
} from "./model";
import { whyNot } from "./rules";

/**
 * The signature provider log: append-only. A send (to the provider, or
 * kept in the built-in way with its reason) and a status read are each
 * one entry. A signed envelope adds its signed file and certificate
 * record as entries of their own. Nothing is removed, and a superseded
 * send is a new entry, never an edit.
 *
 * The on or off switch is the feature switch (`featureOn`), not an entry
 * of this log. The reducer makes the one decision that matters here: the
 * fallback. A send goes to the Demo signature provider only when the
 * switch is on, the connector answers and the send works. Otherwise it is
 * kept in the built-in way, with the reason on record. Time comes from the
 * demo's clock (clockAt) and never from a real one.
 */
export const PROVIDER: ProviderId = "demo-signature";

/** The feature's key in the shared feature switch slice. */
export const SWITCH = "esign-provider" as const;

/** The Demo connector always answers in the demo. */
const REACHABLE = true;

/** What a stored entry holds, before the log adds who, when and seq. */
export type EpStored =
  | { kind: "send"; docId: string; title: string; choice: RouteChoice;
    route: "provider" | "built-in"; reason: FallbackReason | "";
    sendCode: SendCode | ""; envelope: Envelope | null }
  | { kind: "read"; envelopeId: string; docId: string;
    state: ProviderState; reads: number }
  | { kind: "signed"; envelopeId: string; docId: string;
    file: SignedFile; certificate: CertificateRecord };

interface Meta {
  seq: number;
  /** The demo's clock, "10:05". */
  time: string;
  /** Who made the entry (a person id). */
  by: string;
  /** The demo's date, ISO. */
  on: string;
}

export type EpEvent = EpStored & Meta;

/** What a screen asks for, before who and when are added. */
export type EpStep =
  | { kind: "send"; docId: string; title: string; text: string;
    signers: SignerLine[]; choice: RouteChoice }
  | { kind: "read"; envelopeId: string };

/** A step as the reducer takes it: who asked and the demo's date. */
export type EpDraft = EpStep & { by: string; on: string };

export interface EpSlice {
  epLog: EpEvent[];
  /** Counter for seq: made in the reducer, so StrictMode stays sound. */
  nextEp: number;
}

export type EpAction = { type: "esign-provider-log"; event: EpDraft };

export const EP_ACTIONS = ["esign-provider-log"] as const;

export const EP_INITIAL: EpSlice = { epLog: [], nextEp: 1 };

/** The demo clock: 09:30 for the first entry, three minutes apart. */
export function clockAt(seq: number): string {
  const m = (9 * 60 + 30 + (seq - 1) * 3) % (24 * 60);
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  return `${hh}:${String(m % 60).padStart(2, "0")}`;
}

/** What a send becomes: the route, the reason and the envelope. */
export interface SendPlan {
  route: "provider" | "built-in";
  reason: FallbackReason | "";
  sendCode: SendCode | "";
  envelope: Envelope | null;
}

/**
 * The send decision, shared by the reducer, the audit line and the send
 * screens so all name the same route. `on` is the feature switch
 * (`featureOn["esign-provider"]`); `seq` is the entry's own number.
 */
export function planSend(on: boolean, seq: number,
  e: Extract<EpStep, { kind: "send" }>): SendPlan {
  const base = { choice: e.choice, enabled: on,
    reachable: REACHABLE, send: "not-tried" as const };
  const first = routeFor(base, PROVIDER);
  if (first.route === "built-in") {
    return { route: "built-in", reason: first.reason, sendCode: "",
      envelope: null };
  }
  const r = demoProvider().send({ documentId: e.docId, title: e.title,
    text: e.text, signers: e.signers, seq });
  if (r.ok) {
    return { route: "provider", reason: "", sendCode: "",
      envelope: r.envelope };
  }
  const again = routeFor({ ...base, send: "failed" }, PROVIDER);
  return { route: "built-in", sendCode: r.code, envelope: null,
    reason: again.route === "built-in" ? again.reason : "send-failed" };
}

/** A status read: the next step, and the signed file when it is signed. */
function readEntries(log: readonly EpEvent[], envelopeId: string,
  on: string, n: number): EpStored[] {
  const env = envelopeOf(log, envelopeId);
  if (env === null) return [];
  const p = demoProvider();
  const st = p.status(env, readsOf(log, envelopeId) + 1);
  const out: EpStored[] = [{ kind: "read", envelopeId,
    docId: env.documentId, state: st.state, reads: st.reads }];
  if (st.state === "signed") {
    const stamp = { on, time: clockAt(n) };
    out.push({ kind: "signed", envelopeId, docId: env.documentId,
      file: p.fetchSigned(env, stamp),
      certificate: p.certificate(env, stamp) });
  }
  return out;
}

/** The state the reducer reads: the log, and the feature switch. */
export type EpState = EpSlice & { featureOn: FeatureOn };

export function reduceEsignProvider<S extends EpState>(s: S,
  a: EpAction): S {
  const e = a.event;
  if (whyNot(s.epLog, e) !== null) return s;
  const n = s.nextEp;
  const meta = { by: e.by, on: e.on };
  let entries: EpStored[];
  if (e.kind === "send") {
    const p = planSend(s.featureOn[SWITCH], n, e);
    entries = [{ kind: "send", docId: e.docId, title: e.title,
      choice: e.choice, route: p.route, reason: p.reason,
      sendCode: p.sendCode, envelope: p.envelope }];
  } else {
    entries = readEntries(s.epLog, e.envelopeId, e.on, n);
  }
  const events = entries.map((x, i) => ({ ...x, ...meta, seq: n + i,
    time: clockAt(n + i) }) as EpEvent);
  return { ...s, epLog: [...s.epLog, ...events],
    nextEp: n + events.length };
}
