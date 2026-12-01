import { sha256 } from "@payroll/tenant";

/**
 * The one random helper for tokens and secrets in the web app. It draws
 * from the platform's CSPRNG and never from Math.random. Callers pass the
 * token or secret on; a reducer never draws randomness.
 */
export function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(a);
  return Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * The digest a store keeps in place of a token or secret: SHA-256 as 64
 * lowercase hex digits. Compare by digesting the presented value and
 * comparing the full digests, never a prefix or a shorter hash.
 */
export const digestOf = (secret: string): string => sha256(secret);

/** The last four characters: the only visible hint kept for a secret. */
export const lastFour = (secret: string): string => secret.slice(-4);
