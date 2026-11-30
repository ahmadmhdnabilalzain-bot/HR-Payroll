import { randomBytes } from "node:crypto";
import type { SealedFields } from "@payroll/engine/sealing";
import { describe, expect, it } from "vitest";
import {
  letterSealHolds,
  sealLetter,
  type LetterSealInput,
} from "../src/letters/seal-adapter";
import {
  contentHash,
  deriveSealSeed,
  sealHolds,
  sealKeysFromSeed,
  sealOf,
  sealPublicKeyPem,
} from "../src/sealing";

const seedA = Buffer.alloc(32, 7);
const seedB = Buffer.alloc(32, 9);
const fields: SealedFields = { verifyCode: "ABC123", companyId: "c1",
  documentType: "letter", documentId: "d1", purpose: "SIGN_OFF",
  reason: "REASON", signerKind: "STAFF", signerUserId: "u1",
  signerName: "Demo Signer", signerDetail: null, authMethod: "session",
  witnessUserId: null, signOffRequestId: null, contentHash: "h",
  canonVersion: 1, imageHash: null, signedAt: "2026-12-01T08:00:00.000Z" };

describe("content hash", () => {
  it("is stable under key order and sensitive to content and version", () => {
    expect(contentHash({ a: 1, b: 2 })).toBe(contentHash({ b: 2, a: 1 }));
    expect(contentHash({ a: 1 })).not.toBe(contentHash({ a: 2 }));
    expect(contentHash({ a: 1 }, 2)).not.toBe(contentHash({ a: 1 }));
    expect(contentHash({ a: 1 })).toMatch(/^[0-9a-f]{64}$/);
  });
  it("pins one known value so the canonical form cannot drift", () => {
    expect(contentHash({ a: 1 })).toBe(
      "ec73dfdb4eb588e4f65c4286a2d3041201ec1baef1472a5c3ae645932a9d2bfd");
  });
});

describe("seed and keys", () => {
  it("derives the same 32-byte seed from the same master key", () => {
    const master = randomBytes(32);
    const s = deriveSealSeed(master);
    expect(s).toHaveLength(32);
    expect(deriveSealSeed(master).equals(s)).toBe(true);
    expect(deriveSealSeed(master, "other").equals(s)).toBe(false);
  });
  it("refuses a short master key and a seed of the wrong length", () => {
    expect(() => deriveSealSeed(Buffer.alloc(16))).toThrow(/32 bytes/);
    expect(() => sealKeysFromSeed(Buffer.alloc(31))).toThrow(/32 bytes/);
  });
  it("names a key by a stable id and shows a public key", () => {
    const a = sealKeysFromSeed(seedA);
    expect(a.keyId).toMatch(/^[0-9a-f]{16}$/);
    expect(sealKeysFromSeed(seedA).keyId).toBe(a.keyId);
    expect(sealKeysFromSeed(seedB).keyId).not.toBe(a.keyId);
    expect(sealPublicKeyPem(a)).toContain("BEGIN PUBLIC KEY");
  });
});

describe("seal", () => {
  const keys = sealKeysFromSeed(seedA);
  it("holds for the same fields under the same key", () => {
    const s = sealOf(fields, keys);
    expect(s.sealAlg).toBe("Ed25519");
    expect(sealHolds(fields, s, keys)).toBe(true);
  });
  it("is deterministic for the same fields", () => {
    expect(sealOf(fields, keys)).toEqual(sealOf(fields, keys));
  });
  it("breaks when any field changes", () => {
    const s = sealOf(fields, keys);
    expect(sealHolds({ ...fields, signerName: "Someone Else" }, s, keys))
      .toBe(false);
    expect(sealHolds({ ...fields, contentHash: "x" }, s, keys)).toBe(false);
  });
  it("does not hold under another key, algorithm or mangled seal", () => {
    const s = sealOf(fields, keys);
    expect(sealHolds(fields, s, sealKeysFromSeed(seedB))).toBe(false);
    expect(sealHolds(fields, { ...s, sealAlg: "RSA" }, keys)).toBe(false);
    expect(sealHolds(fields, { ...s, seal: "!!!" }, keys)).toBe(false);
  });
});

describe("letter seal adapter", () => {
  const keys = sealKeysFromSeed(seedA);
  const letter: LetterSealInput = { companyId: "c1", letterId: "l1",
    kind: "employment", lang: "en", templateId: "t1", templateVersion: 2,
    fileSha256: "a".repeat(64), employeeId: "e1", issuedBy: "u1",
    issuedAt: "2026-12-01T08:00:00.000Z" };
  it("seals a letter record and holds while it is unchanged", () => {
    const rec = sealLetter(letter, "VERIFY1", "Demo HR", keys);
    expect(rec.fields.documentType).toBe("letter");
    expect(letterSealHolds(letter, rec, keys)).toBe(true);
  });
  it("breaks when the stored file hash is changed afterwards", () => {
    const rec = sealLetter(letter, "VERIFY1", "Demo HR", keys);
    expect(letterSealHolds({ ...letter, fileSha256: "b".repeat(64) }, rec,
      keys)).toBe(false);
  });
  it("breaks when the sealed fields are edited", () => {
    const rec = sealLetter(letter, "VERIFY1", "Demo HR", keys);
    const edited = { ...rec, fields: { ...rec.fields, signerName: "X" } };
    expect(letterSealHolds(letter, edited, keys)).toBe(false);
  });
});
