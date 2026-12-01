/** A random candidate link token, `cand_` plus 32 hex digits. The caller
 * passes it on; only its hash (demoHash, preboarding/token.ts) is stored. */
export function newCandToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `cand_${Array.from(bytes, (x) => x.toString(16)
    .padStart(2, "0")).join("")}`;
}
