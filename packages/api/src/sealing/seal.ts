import {
  createHash,
  createPrivateKey,
  createPublicKey,
  hkdfSync,
  sign,
  verify,
  type KeyObject,
} from "node:crypto";
import {
  SEAL_ALG,
  sealMessageText,
  type SealedFields,
} from "@payroll/engine/sealing";
import { CodedError } from "../coded-error";

/**
 * A seal over a signature record: an Ed25519 signature over its fields
 * (who, when, why, the document hash). It makes the record itself
 * tamper-evident: a row edited afterwards no longer matches its seal.
 * This module never generates, reads or stores a key: the caller passes
 * the seed in and keeps the private key. The public key can be shown so
 * anyone can check a seal. A seal is evidence of integrity only; it
 * makes no claim about legal standing.
 */
const PKCS8_ED25519_PREFIX = Buffer.from("302e020100300506032b657004220420",
  "hex");
const SEED_BYTES = 32;

/** The context string that ties a derived seed to this one purpose. */
export const SEAL_SEED_CONTEXT = "payroll-document-seal-v1";

export interface SealKeys {
  privateKey: KeyObject;
  publicKey: KeyObject;
  keyId: string;
}

export interface Seal { seal: string; sealKeyId: string; sealAlg: string }

/** A 32-byte seal seed derived from a master key (HKDF-SHA256). */
export function deriveSealSeed(masterKey: Uint8Array,
  context: string = SEAL_SEED_CONTEXT): Buffer {
  if (masterKey.length < SEED_BYTES) {
    throw new CodedError("SEAL_KEY_TOO_SHORT",
      "The master key must be at least 32 bytes",
      { bytes: String(masterKey.length) });
  }
  return Buffer.from(hkdfSync("sha256", masterKey, Buffer.alloc(0), context,
    SEED_BYTES));
}

/** Key objects from a caller-held 32-byte seed. */
export function sealKeysFromSeed(seed: Uint8Array): SealKeys {
  if (seed.length !== SEED_BYTES) {
    throw new CodedError("SEAL_SEED_LENGTH", "The seal seed must be 32 bytes",
      { bytes: String(seed.length) });
  }
  const privateKey = createPrivateKey({ format: "der", type: "pkcs8",
    key: Buffer.concat([PKCS8_ED25519_PREFIX, seed]) });
  const publicKey = createPublicKey(privateKey);
  const raw = publicKey.export({ format: "der", type: "spki" });
  return { privateKey, publicKey,
    keyId: createHash("sha256").update(raw).digest("hex").slice(0, 16) };
}

/** The public key in PEM, for a verification page. */
export function sealPublicKeyPem(keys: SealKeys): string {
  return keys.publicKey.export({ format: "pem", type: "spki" }).toString();
}

const message = (f: SealedFields): Buffer =>
  Buffer.from(sealMessageText(f), "utf8");

export function sealOf(fields: SealedFields, keys: SealKeys): Seal {
  return { seal: sign(null, message(fields), keys.privateKey)
    .toString("base64"), sealKeyId: keys.keyId, sealAlg: SEAL_ALG };
}

/**
 * True when the seal matches the fields under this key; false for
 * another key id, another algorithm, bad base64 or any changed field.
 */
export function sealHolds(fields: SealedFields, seal: Seal,
  keys: SealKeys): boolean {
  if (seal.sealAlg !== SEAL_ALG || seal.sealKeyId !== keys.keyId) return false;
  try {
    return verify(null, message(fields), keys.publicKey,
      Buffer.from(seal.seal, "base64"));
  } catch {
    return false;
  }
}
