import { canonicalText } from "./canonical";

/** The signature algorithm the API seals with (Ed25519). */
export const SEAL_ALG = "Ed25519";

/**
 * The fields a seal covers. Changing any of them, or the content hash,
 * breaks the seal. A seal makes the record tamper-evident; it does not
 * say what any law makes of the signature.
 */
export interface SealedFields {
  verifyCode: string;
  companyId: string;
  documentType: string;
  documentId: string;
  purpose: "SIGN_OFF" | "AUTHOR" | "REVIEW" | "RECEIPT";
  reason: string;
  signerKind: "STAFF" | "EXTERNAL";
  signerUserId: string | null;
  signerName: string;
  signerDetail: string | null;
  authMethod: string;
  witnessUserId: string | null;
  signOffRequestId: string | null;
  contentHash: string;
  canonVersion: number;
  imageHash: string | null;
  /** ISO instant in UTC, "YYYY-MM-DDTHH:MM:SS.mmmZ". */
  signedAt: string;
}

/** The exact text a seal is signed over. */
export function sealMessageText(fields: SealedFields): string {
  return `payroll-seal-fields-v1\n${canonicalText(fields)}`;
}
