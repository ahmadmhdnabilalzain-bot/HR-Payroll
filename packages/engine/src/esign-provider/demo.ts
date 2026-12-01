import { certificateFor } from "./certificate";
import type {
  Envelope,
  ProviderDescription,
  ProviderState,
  SendCode,
  SendRequest,
  ProviderSendResult,
  SignatureProvider,
  SignedFile,
  SignedStamp,
  SignerLine,
  StatusReading,
} from "./types";

/**
 * The Demo signature provider (the Demo connector). Plain functions of
 * their inputs: no clock, no randomness, no memory and no network. It
 * reaches no signature service, and nothing it returns shows that any
 * real service behaves this way. The envelope number is the caller's
 * count, so one request gives one answer.
 */

export const ESIGN_DEMO_DESCRIPTION: ProviderDescription = {
  id: "demo-signature",
  label: "Demo signature provider",
  connector: "Demo connector",
  simulated: true,
};

/**
 * A fixed fictional fingerprint from the demo fixtures. It is not a hash
 * of the document: no crypto call is made in the demo.
 */
export const DEMO_FINGERPRINT =
  "9c4e2b7a1f08d3e6b5a2c9f14d7e80b3a6c1f25d9e4b7a08c3d6e1f92b5a4c70";

export const envelopeIdFor = (seq: number): string =>
  `DEMO-ENV-${String(seq).padStart(4, "0")}`;

/** The demo's steps: sent, then viewed on the first read, then signed. */
export const statusAt = (reads: number): ProviderState =>
  reads <= 0 ? "sent" : reads === 1 ? "viewed" : "signed";

/** Why a send is refused, or null. Chains must rise from order 1. */
export function whySend(req: SendRequest): SendCode | null {
  if (!Number.isInteger(req.seq) || req.seq < 1) return "SEQ_INVALID";
  if (req.signers.length === 0) return "NO_SIGNERS";
  if (req.signers.some((s) => s.name.trim() === "")) {
    return "SIGNER_NAME_MISSING";
  }
  const sorted = req.signers.every((s, i) => s.order > 0 &&
    (i === 0 || s.order > req.signers[i - 1]!.order));
  if (!sorted) return "SIGNER_ORDER_INVALID";
  if (req.text.trim() === "") return "TEXT_EMPTY";
  return null;
}

const copyOf = (signers: readonly SignerLine[]): SignerLine[] =>
  signers.map((s) => ({ order: s.order, name: s.name, role: s.role }));

export function sendEsignDemo(req: SendRequest): ProviderSendResult {
  const code = whySend(req);
  if (code !== null) return { ok: false, code };
  return { ok: true, envelope: {
    envelopeId: envelopeIdFor(req.seq),
    provider: "demo-signature",
    documentId: req.documentId,
    title: req.title,
    text: req.text,
    fingerprint: DEMO_FINGERPRINT,
    signers: copyOf(req.signers),
  } };
}

export function statusEsignDemo(env: Envelope, reads: number): StatusReading {
  return { envelopeId: env.envelopeId, state: statusAt(reads), reads };
}

/** The signed file: the text, then one line per signer. Plain text. */
export function fetchEsignDemo(env: Envelope, stamp: SignedStamp): SignedFile {
  const lines = env.signers.map((s) => `${s.order}. ${s.name}, ${s.role}: ` +
    `signed ${stamp.on} ${stamp.time}`);
  return {
    fileName: `${env.envelopeId.toLowerCase()}-signed.txt`,
    text: [env.text, "", `Envelope ${env.envelopeId}, ` +
      `${ESIGN_DEMO_DESCRIPTION.label} (${ESIGN_DEMO_DESCRIPTION.connector}).`,
    ...lines].join("\n"),
  };
}

export function demoProvider(): SignatureProvider {
  return {
    describe: () => ESIGN_DEMO_DESCRIPTION,
    send: sendEsignDemo,
    status: statusEsignDemo,
    fetchSigned: fetchEsignDemo,
    certificate: (env, stamp) => certificateFor(env, ESIGN_DEMO_DESCRIPTION,
      stamp),
  };
}
