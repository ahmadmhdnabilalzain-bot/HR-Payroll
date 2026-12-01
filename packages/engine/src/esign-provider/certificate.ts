import type {
  Envelope,
  ProviderDescription,
  ProviderId,
  SignedStamp,
} from "./types";

/**
 * The certificate record for a signed envelope. It records who signed,
 * when, with which provider and the document's fingerprint. It is a
 * record of the exchange only: never a qualified certificate, and never
 * a claim that the signing is legally valid or accepted by anyone.
 */
export interface CertificateSigner {
  order: number;
  name: string;
  role: string;
  signedOn: string;
  signedTime: string;
}

export interface CertificateRecord {
  kind: "record";
  envelopeId: string;
  provider: ProviderId;
  providerLabel: string;
  connector: string;
  documentId: string;
  title: string;
  fingerprintAlgorithm: "SHA-256";
  fingerprint: string;
  signers: CertificateSigner[];
  outcome: "signed";
  recordedOn: string;
  recordedTime: string;
}

export function certificateFor(env: Envelope, d: ProviderDescription,
  stamp: SignedStamp): CertificateRecord {
  return {
    kind: "record",
    envelopeId: env.envelopeId,
    provider: env.provider,
    providerLabel: d.label,
    connector: d.connector,
    documentId: env.documentId,
    title: env.title,
    fingerprintAlgorithm: "SHA-256",
    fingerprint: env.fingerprint,
    signers: env.signers.map((s) => ({ order: s.order, name: s.name,
      role: s.role, signedOn: stamp.on, signedTime: stamp.time })),
    outcome: "signed",
    recordedOn: stamp.on,
    recordedTime: stamp.time,
  };
}
