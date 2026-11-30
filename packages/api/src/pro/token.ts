import { createHash } from "node:crypto";
import { PRO_TOKEN_PATTERN } from "@payroll/contract";

/**
 * A PRO link token: `prl_` and 32 random bytes in base64url (43
 * characters, 256 bits). Only its SHA-256 hash is ever stored; the
 * token itself is shown once, when the link is made. 256 random bits
 * need no slow hash.
 */
export function newProToken(randomBytes: (n: number) => Uint8Array)
  : string {
  return `prl_${Buffer.from(randomBytes(32)).toString("base64url")}`;
}

export const isProToken = (s: string): boolean => PRO_TOKEN_PATTERN.test(s);

/** SHA-256 hex of the token text. */
export function hashProToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
