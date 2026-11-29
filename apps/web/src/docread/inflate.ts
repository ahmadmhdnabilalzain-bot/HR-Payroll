/**
 * Inflate with the browser's own DecompressionStream (no library).
 * "deflate" is the zlib wrapper a PDF Flate stream uses; "deflate-raw"
 * is what a zip entry holds. Output is capped so a small file cannot
 * grow without bound.
 */
export type Inflate = (bytes: Uint8Array, format: "deflate" |
  "deflate-raw", max?: number) => Promise<Uint8Array>;

export const MAX_INFLATED = 2_000_000;

export const inflate: Inflate = async (bytes, format,
  max = MAX_INFLATED) => {
  const ds = new DecompressionStream(format);
  const writer = ds.writable.getWriter();
  // Errors surface on the read side; do not leave a rejected promise.
  void writer.write(bytes as unknown as BufferSource).catch(() => {});
  void writer.close().catch(() => {});
  const reader = ds.readable.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) {
      void reader.cancel().catch(() => {});
      throw new Error("inflated data is too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
