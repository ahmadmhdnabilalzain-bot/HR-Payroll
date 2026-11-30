import { describe, expect, it } from "vitest";
import {
  CANON_VERSION,
  canonicalText,
  differences,
  hashInput,
  normalise,
  sealMessageText,
  type SealedFields,
} from "../src/sealing";

describe("canonical text", () => {
  it("gives the same text whatever the order of keys", () => {
    const a = { b: 1, a: { y: "x", x: [1, 2] } };
    const b = { a: { x: [1, 2], y: "x" }, b: 1 };
    expect(canonicalText(a)).toBe(canonicalText(b));
    expect(canonicalText(a)).toBe('{"a":{"x":["1","2"],"y":"x"},"b":"1"}');
  });
  it("writes big integers and numbers as plain strings", () => {
    expect(normalise({ fils: 12345n, qty: 2.5 }))
      .toEqual({ fils: "12345", qty: "2.5" });
  });
  it("leaves out undefined keys and writes null for the rest", () => {
    expect(canonicalText({ a: undefined, b: null, c: [undefined] }))
      .toBe('{"b":null,"c":[null]}');
  });
  it("refuses what it cannot write rather than dropping it", () => {
    expect(() => canonicalText({ a: Number.NaN })).toThrow(/canonical form/);
    expect(() => canonicalText({ a: () => 1 })).toThrow(/canonical form/);
    expect(() => canonicalText({ a: Symbol("x") })).toThrow(/canonical form/);
  });
  it("puts the version in what is hashed", () => {
    expect(hashInput({ a: 1 })).toBe('payroll-seal-v1\n{"a":"1"}');
    expect(hashInput({ a: 1 }, 2)).not.toBe(hashInput({ a: 1 }));
    expect(CANON_VERSION).toBe(1);
  });
});

describe("differences", () => {
  it("names the paths that changed", () => {
    const before = { lines: [{ qty: 1 }, { qty: 2 }], note: "a" };
    const after = { lines: [{ qty: 1 }, { qty: 3 }], note: "a", extra: true };
    expect(differences(before, after)).toEqual([
      { path: "extra", before: "(none)", after: "true" },
      { path: "lines.1.qty", before: "2", after: "3" },
    ]);
  });
  it("is empty for the same content and respects the limit", () => {
    expect(differences({ a: 1 }, { a: 1 })).toEqual([]);
    expect(differences({ a: 1, b: 1, c: 1 }, { a: 2, b: 2, c: 2 }, 2))
      .toHaveLength(2);
  });
});

describe("sealed fields text", () => {
  const fields: SealedFields = { verifyCode: "ABC123", companyId: "c1",
    documentType: "letter", documentId: "d1", purpose: "AUTHOR",
    reason: "LETTER_ISSUED", signerKind: "STAFF", signerUserId: "u1",
    signerName: "Demo Signer", signerDetail: null, authMethod: "session",
    witnessUserId: null, signOffRequestId: null, contentHash: "h",
    canonVersion: 1, imageHash: null, signedAt: "2026-12-01T08:00:00.000Z" };
  it("starts with the version line and changes with any field", () => {
    expect(sealMessageText(fields).startsWith("payroll-seal-fields-v1\n"))
      .toBe(true);
    expect(sealMessageText({ ...fields, reason: "OTHER" }))
      .not.toBe(sealMessageText(fields));
  });
});
