/**
 * Removes the metadata a photo carries (camera, time, GPS position,
 * thumbnail, software, free text) from JPEG and PNG bytes before they
 * are stored, without decoding or re-encoding the picture: segments
 * and chunks are copied or dropped whole, so the pixels are exactly
 * the ones uploaded. Other types (PDF) are returned as they are.
 *
 * JPEG keeps: the JFIF header (APP0), the colour profile (an APP2
 * "ICC_PROFILE" segment), the Adobe colour flag (APP14) and every
 * segment the picture itself needs. Every other application segment
 * and every comment goes. The one EXIF field a viewer needs, the
 * orientation, is kept in a new minimal EXIF segment when it is not
 * the default, so a phone photo does not turn on its side.
 *
 * PNG drops the text chunks (tEXt, zTXt, iTXt), the EXIF chunk and
 * the modification time.
 *
 * A file that does not parse (truncated, bad lengths) is returned
 * unchanged: it cannot be shown either way, and the type check has
 * already passed. The caller stores, sizes and hashes what this
 * returns, so the recorded size and sha256 describe the stored bytes.
 */
const SOI = [0xff, 0xd8];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
const ICC = "ICC_PROFILE\0";
const EXIF = "Exif\0\0";

const startsWith = (b: Uint8Array, magic: readonly number[], at = 0) =>
  b.length >= at + magic.length && magic.every((m, i) => b[at + i] === m);

const ascii = (b: Uint8Array, at: number, n: number) =>
  String.fromCharCode(...b.subarray(at, at + n));

export function stripMetadata(bytes: Uint8Array): Uint8Array {
  if (startsWith(bytes, SOI)) return stripJpeg(bytes) ?? bytes;
  if (startsWith(bytes, PNG_SIGNATURE)) return stripPng(bytes) ?? bytes;
  return bytes;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** The orientation (2 to 8) in an EXIF payload, or null. */
function orientationOf(b: Uint8Array, start: number, end: number)
  : number | null {
  const t = start + EXIF.length;
  if (end - t < 14) return null;
  const little = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!little && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (o: number) => v.getUint16(o, little);
  const u32 = (o: number) => v.getUint32(o, little);
  if (u16(t + 2) !== 42) return null;
  const ifd = t + u32(t + 4);
  if (ifd < t || ifd + 2 > end) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > end) return null;
    if (u16(e) === 0x0112) {
      const o = u16(e + 8);
      return o >= 2 && o <= 8 ? o : null;
    }
  }
  return null;
}

/** A minimal EXIF segment holding only the orientation. */
function orientationSegment(o: number): Uint8Array {
  const body = [
    ...Array.from(EXIF, (c) => c.charCodeAt(0)),
    0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8, // big endian, IFD0 at 8
    0, 1, // one entry
    0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, // Orientation, SHORT
    0, 0, 0, 0, // no further IFD
  ];
  return Uint8Array.from([0xff, 0xe1, 0, body.length + 2, ...body]);
}

function stripJpeg(b: Uint8Array): Uint8Array | null {
  const kept: Uint8Array[] = [b.subarray(0, 2)];
  let orientation: number | null = null;
  let at = 2;
  let extraAt = -1; // where the orientation segment goes
  while (at < b.length) {
    if (b[at] !== 0xff) return null;
    while (b[at + 1] === 0xff) at += 1; // fill bytes
    const marker = b[at + 1];
    if (marker === undefined) return null;
    if (marker === 0xd9) { // EOI before any scan: nothing to show
      return null;
    }
    // Standalone markers have no length.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      kept.push(b.subarray(at, at + 2));
      at += 2;
      continue;
    }
    if (at + 4 > b.length) return null;
    const len = (b[at + 2]! << 8) | b[at + 3]!;
    const end = at + 2 + len;
    if (len < 2 || end > b.length) return null;
    const seg = b.subarray(at, end);
    if (marker === 0xda) { // the scan: the rest is picture data
      kept.push(b.subarray(at, endOfImage(b, end)));
      return finish(kept, orientation, extraAt);
    }
    const data = at + 4;
    if (marker === 0xe1 && ascii(b, data, EXIF.length) === EXIF &&
      orientation === null) {
      orientation = orientationOf(b, data, end);
    }
    if (keepSegment(b, marker, data, end)) {
      kept.push(seg);
      if (marker === 0xe0 && extraAt < 0) extraAt = kept.length;
    }
    at = end;
  }
  return null;
}

function finish(kept: Uint8Array[], orientation: number | null,
  extraAt: number): Uint8Array {
  if (orientation !== null) {
    kept.splice(extraAt < 0 ? 1 : extraAt, 0,
      orientationSegment(orientation));
  }
  return concat(kept);
}

/**
 * Just past the first end-of-image marker after the scan header. In
 * scan data an 0xFF is always followed by 0x00 or a restart or table
 * marker, never 0xD9, so the first 0xFFD9 ends the picture. What
 * follows (a second picture, a thumbnail with its own EXIF, a phone's
 * trailer) is not kept.
 */
function endOfImage(b: Uint8Array, from: number): number {
  for (let i = from; i + 1 < b.length; i++) {
    if (b[i] === 0xff && b[i + 1] === 0xd9) return i + 2;
  }
  return b.length;
}

/** JFIF, the colour profile and APP14 stay; other APPn and COM go. */
function keepSegment(b: Uint8Array, marker: number, data: number,
  end: number): boolean {
  if (marker === 0xfe) return false; // comment
  // The JFIF extension (JFXX) carries a thumbnail.
  if (marker === 0xe0) return ascii(b, data, 5) === "JFIF\0";
  if (marker === 0xe2) return ascii(b, data, ICC.length) === ICC &&
    end - data >= ICC.length;
  if (marker >= 0xe1 && marker <= 0xef) return marker === 0xee;
  return true;
}

function stripPng(b: Uint8Array): Uint8Array | null {
  const kept: Uint8Array[] = [b.subarray(0, 8)];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = 8;
  while (at + 12 <= b.length) {
    const len = v.getUint32(at);
    const end = at + 12 + len;
    if (end > b.length) return null;
    const type = ascii(b, at + 4, 4);
    if (!PNG_DROP.has(type)) kept.push(b.subarray(at, end));
    at = end;
    if (type === "IEND") {
      // Anything after IEND is not part of the picture.
      return concat(kept);
    }
  }
  return null;
}
