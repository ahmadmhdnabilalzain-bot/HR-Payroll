import { createHash, createPrivateKey, createPublicKey, hkdfSync, sign, verify, type KeyObject } from "node:crypto";
import { canonicalText } from "./canonical";

/**
 * The system's seal over each electronic signature record: an Ed25519 signature over the record's
 * fields (who, when, why, the document hash, the drawn image's hash). It makes the record itself
 * tamper-evident: a row edited in the database no longer matches its seal. The private key never
 * leaves the server; the public key is shown on the verification page so anyone can check a seal.
 *
 * The key comes from SIGNATURE_SEAL_KEY (32 bytes, base64) when set, otherwise it is derived from
 * APP_ENCRYPTION_KEY with HKDF-SHA256 for this one purpose, so no new secret is needed. The key id
 * stored with each seal names the key, so a key change does not break older seals' meaning (the
 * old public key is then needed to check them; see docs/E-SIGNATURE.md).
 */

export const SEAL_ALG = "Ed25519";
const PKCS8_ED25519_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");

type Env = Record<string, string | undefined>;

function seedFrom(env: Env): Buffer {
  const explicit = env.SIGNATURE_SEAL_KEY?.trim();
  if (explicit) {
    const seed = Buffer.from(explicit, "base64");
    if (seed.length !== 32) throw new Error("SIGNATURE_SEAL_KEY must be 32 bytes, base64-encoded.");
    return seed;
  }
  const base = env.APP_ENCRYPTION_KEY;
  if (!base) throw new Error("APP_ENCRYPTION_KEY is not set, so electronic signatures cannot be sealed.");
  return deriveSealSeed(Buffer.from(base, "base64"));
}

/**
 * The seal seed derived from an APP_ENCRYPTION_KEY. The key-rotation script prints this for the OLD key so
 * SIGNATURE_SEAL_KEY can pin it, which keeps old seals verifying after the key changes (docs/OPERATIONS.md).
 */
export function deriveSealSeed(appKey: Buffer): Buffer {
  return Buffer.from(hkdfSync("sha256", appKey, Buffer.alloc(0), "manar-esignature-seal-v1", 32));
}

export type SealKeys = { privateKey: KeyObject; publicKey: KeyObject; keyId: string };

export function sealKeys(env: Env = process.env): SealKeys {
  const privateKey = createPrivateKey({ key: Buffer.concat([PKCS8_ED25519_PREFIX, seedFrom(env)]), format: "der", type: "pkcs8" });
  const publicKey = createPublicKey(privateKey);
  const raw = publicKey.export({ format: "der", type: "spki" });
  return { privateKey, publicKey, keyId: createHash("sha256").update(raw).digest("hex").slice(0, 16) };
}

/** The public key in PEM, for the verification page and auditors. */
export function sealPublicKeyPem(env: Env = process.env): string {
  return sealKeys(env).publicKey.export({ format: "pem", type: "spki" }).toString();
}

/** The fields a seal covers. Changing any of them, or the document hash, breaks the seal. */
export type SealedFields = {
  verifyCode: string;
  companyId: string;
  documentType: string;
  documentId: string;
  purpose: "APPROVAL" | "AUTHOR" | "REVIEW" | "RECEIPT";
  reason: string;
  signerKind: "STAFF" | "CUSTOMER";
  signerUserId: string | null;
  signerName: string;
  signerDetail: string | null;
  authMethod: string;
  witnessUserId: string | null;
  approvalRequestId: string | null;
  contentHash: string;
  canonVersion: number;
  imageHash: string | null;
  signedAt: Date;
};

function message(fields: SealedFields): Buffer {
  return Buffer.from(`manar-esig-seal-v1\n${canonicalText(fields)}`, "utf8");
}

export function sealOf(fields: SealedFields, keys: SealKeys = sealKeys()): { seal: string; sealKeyId: string; sealAlg: string } {
  return { seal: sign(null, message(fields), keys.privateKey).toString("base64"), sealKeyId: keys.keyId, sealAlg: SEAL_ALG };
}

/** True when the seal matches the fields under the current key; false for another key id or any change. */
export function sealHolds(fields: SealedFields, seal: { seal: string; sealKeyId: string; sealAlg: string }, keys: SealKeys = sealKeys()): boolean {
  if (seal.sealAlg !== SEAL_ALG || seal.sealKeyId !== keys.keyId) return false;
  try {
    return verify(null, message(fields), keys.publicKey, Buffer.from(seal.seal, "base64"));
  } catch {
    return false;
  }
}
