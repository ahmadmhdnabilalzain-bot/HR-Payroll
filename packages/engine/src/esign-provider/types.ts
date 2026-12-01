/**
 * The digital signature provider port: an outside signature service
 * that takes a document and its signers, reports where the envelope
 * stands, hands back the signed file and records who signed. This file
 * holds types and constants only: no network, no clock, no randomness.
 *
 * A certificate record made from the port is a record of the exchange.
 * It is not a qualified certificate, and no screen may call it one.
 */

import type { CertificateRecord } from "./certificate";

export type ProviderId = "demo-signature";

export const PROVIDER_IDS: readonly ProviderId[] = ["demo-signature"];

export interface ProviderDescription {
  id: ProviderId;
  /** The name a screen shows. */
  label: string;
  /** The kind of connection: the Demo connector reaches no service. */
  connector: string;
  /** True: nothing real is reached. */
  simulated: boolean;
}

/** One line of the signing chain: who signs, in what place. */
export interface SignerLine {
  /** 1 signs first. Orders are positive and rise along the list. */
  order: number;
  name: string;
  role: string;
}

export interface SendRequest {
  documentId: string;
  title: string;
  /** The text the signers see. The signed file is made from it. */
  text: string;
  signers: readonly SignerLine[];
  /** The envelope number, counted by the caller (never a clock). */
  seq: number;
}

/** A sent envelope as the provider made it. */
export interface Envelope {
  envelopeId: string;
  provider: ProviderId;
  documentId: string;
  title: string;
  text: string;
  /** SHA-256 style: 64 hex digits. The demo uses a fixture value. */
  fingerprint: string;
  signers: readonly SignerLine[];
}

export type SendCode =
  | "SEQ_INVALID"
  | "NO_SIGNERS"
  | "SIGNER_NAME_MISSING"
  | "SIGNER_ORDER_INVALID"
  | "TEXT_EMPTY";

export type ProviderSendResult =
  | { ok: true; envelope: Envelope }
  | { ok: false; code: SendCode };

/** Where an envelope stands. It only ever moves forward. */
export type ProviderState = "sent" | "viewed" | "signed";

export interface StatusReading {
  envelopeId: string;
  state: ProviderState;
  /** Status reads so far, this one included. */
  reads: number;
}

/** When a signing was done: the demo's date and clock. */
export interface SignedStamp {
  on: string;
  time: string;
}

export interface SignedFile {
  fileName: string;
  text: string;
}

/** The port. Five calls, no cancel and no credential. */
export interface SignatureProvider {
  describe(): ProviderDescription;
  send(req: SendRequest): ProviderSendResult;
  status(env: Envelope, reads: number): StatusReading;
  fetchSigned(env: Envelope, stamp: SignedStamp): SignedFile;
  certificate(env: Envelope, stamp: SignedStamp): CertificateRecord;
}
