import { CANON_VERSION, type SealedFields } from "@payroll/engine/sealing";
import { contentHash } from "../sealing/hash";
import {
  sealHolds,
  sealOf,
  type Seal,
  type SealKeys,
} from "../sealing/seal";

/**
 * A tamper-evident seal over an issued letter's record. It binds the
 * letter's stored file hash, kind, language and issue details to a
 * signer record, so a later edit to any of them is visible. Keys are
 * passed in by the caller; nothing here stores or generates one. The
 * seal shows integrity of the record only, and says nothing about any
 * legal effect.
 */
export interface LetterSealInput {
  companyId: string;
  letterId: string;
  kind: string;
  lang: string;
  templateId: string;
  templateVersion: number;
  /** SHA-256 of the issued file, as the letter row stores it. */
  fileSha256: string;
  employeeId: string | null;
  issuedBy: string;
  /** ISO instant in UTC. */
  issuedAt: string;
}

/** The content hash of the letter record (not of the file bytes). */
export function letterContentHash(l: LetterSealInput): string {
  return contentHash({ letterId: l.letterId, kind: l.kind, lang: l.lang,
    templateId: l.templateId, templateVersion: l.templateVersion,
    fileSha256: l.fileSha256, employeeId: l.employeeId });
}

/** The sealed fields for a letter, given who issued it and a code. */
export function letterSealFields(l: LetterSealInput, verifyCode: string,
  issuerName: string): SealedFields {
  return { verifyCode, companyId: l.companyId, documentType: "letter",
    documentId: l.letterId, purpose: "AUTHOR", reason: "LETTER_ISSUED",
    signerKind: "STAFF", signerUserId: l.issuedBy, signerName: issuerName,
    signerDetail: null, authMethod: "session", witnessUserId: null,
    signOffRequestId: null, contentHash: letterContentHash(l),
    canonVersion: CANON_VERSION, imageHash: null, signedAt: l.issuedAt };
}

export function sealLetter(l: LetterSealInput, verifyCode: string,
  issuerName: string, keys: SealKeys): { fields: SealedFields; seal: Seal } {
  const fields = letterSealFields(l, verifyCode, issuerName);
  return { fields, seal: sealOf(fields, keys) };
}

/** True when the letter still matches the record that was sealed. */
export function letterSealHolds(l: LetterSealInput, record: {
  fields: SealedFields; seal: Seal }, keys: SealKeys): boolean {
  return record.fields.contentHash === letterContentHash(l) &&
    record.fields.documentId === l.letterId &&
    sealHolds(record.fields, record.seal, keys);
}
