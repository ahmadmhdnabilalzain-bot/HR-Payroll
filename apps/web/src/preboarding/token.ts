import { randomHex } from "../lib/secrets";

/** A random link token. The caller passes it to the store; reducers
 * never draw randomness. Only its digest (lib/secrets digestOf) is
 * stored. */
export function newToken(): string {
  return `pre_${randomHex(16)}`;
}
