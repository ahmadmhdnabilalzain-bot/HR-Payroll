import { randomHex } from "../lib/secrets";

/** A random candidate link token, `cand_` plus 32 hex digits. The caller
 * passes it on; only its digest (lib/secrets digestOf) is stored. */
export function newCandToken(): string {
  return `cand_${randomHex(16)}`;
}
