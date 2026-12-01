/** FNV-1a 32-bit. Demo only: the real build hashes with SHA-256 on the
 * server, as the PRO portal does. Only the hash is stored. */
export function demoHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** A random link token. The caller passes it to the store; reducers
 * never draw randomness. */
export function newToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return `pre_${Array.from(bytes, (x) => x.toString(16)
    .padStart(2, "0")).join("")}`;
}
