/**
 * Removes the metadata a photo carries (camera, time, GPS position,
 * thumbnail, software, free text) from JPEG and PNG bytes in the
 * browser, before the picture enters the store. Same semantics as the
 * server's packages/api/src/files/strip-metadata.ts (the web app
 * cannot import from the api package, so the logic is duplicated and
 * the two are kept in step by their tests). The picture is never
 * decoded or re-encoded: segments and chunks are copied or dropped
 * whole, so the pixels are exactly the ones picked.
 *
 * JPEG keeps the JFIF header, the ICC colour profile, the Adobe flag
 * and every segment the picture needs; every other application
 * segment (EXIF, GPS, XMP, thumbnails) and every comment goes. The
 * orientation is kept in a new minimal EXIF segment when it is not the
 * default, so a phone photo does not turn on its side. PNG drops
 * tEXt, zTXt, iTXt, eXIf and tIME. A file that does not parse is
 * returned unchanged. Other types (PDF) are returned as they are.
 */
const SOI = [0xff, 0xd8];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
const ICC = "ICC_PROFILE\0";
const EXIF = "Exif\0\0";
const XMP = "http://ns.adobe.com/xap/1.0/\0";

const startsWith = (b: Uint8Array, magic: readonly number[], at = 0) =>
  b.length >= at + magic.length && magic.every((m, i) => b[at + i] === m);

const ascii = (b: Uint8Array, at: number, n: number) => {
  let out = "";
  for (let i = at; i < at + n && i < b.length; i++) {
    out += String.fromCharCode(b[i]!);
  }
  return out;
};

export type PhotoKind = "jpeg" | "png" | "other";

export function kindOf(bytes: Uint8Array): PhotoKind {
  if (startsWith(bytes, SOI)) return "jpeg";
  if (startsWith(bytes, PNG_SIGNATURE)) return "png";
  return "other";
}

/** The picture without its metadata (the same bytes when unparsable). */
export function stripPhotoBytes(bytes: Uint8Array): Uint8Array {
  const k = kindOf(bytes);
  if (k === "jpeg") return stripJpeg(bytes) ?? bytes;
  if (k === "png") return stripPng(bytes) ?? bytes;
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

/** What a TIFF block (the body of an EXIF segment) holds. */
export interface TiffFacts {
  orientation: number | null;
  gps: boolean;
  camera: boolean;
  time: boolean;
}

const NONE: TiffFacts = { orientation: null, gps: false, camera: false,
  time: false };

/** Reads the tags that matter from the TIFF block at `t`. */
export function tiffFacts(b: Uint8Array, t: number, end: number)
  : TiffFacts {
  if (end - t < 14 || end > b.length) return NONE;
  const little = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!little && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return NONE;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (o: number) => v.getUint16(o, little);
  const u32 = (o: number) => v.getUint32(o, little);
  if (u16(t + 2) !== 42) return NONE;
  /** The (tag, value offset) pairs of the IFD at `off` from `t`. */
  const entries = (off: number): [number, number][] => {
    const ifd = t + off;
    if (ifd < t || ifd + 2 > end) return [];
    const out: [number, number][] = [];
    const count = Math.min(u16(ifd), 512);
    for (let i = 0; i < count; i++) {
      const e = ifd + 2 + i * 12;
      if (e + 12 > end) break;
      out.push([u16(e), e + 8]);
    }
    return out;
  };
  const top = entries(u32(t + 4));
  const has = (tag: number) => top.some(([k]) => k === tag);
  const at = (tag: number) => top.find(([k]) => k === tag)?.[1];
  let orientation: number | null = null;
  const oAt = at(0x0112);
  if (oAt !== undefined) {
    const o = u16(oAt);
    orientation = o >= 2 && o <= 8 ? o : null;
  }
  let gps = false;
  const gAt = at(0x8825);
  if (gAt !== undefined) {
    gps = entries(u32(gAt)).some(([k]) => k === 0x0002 || k === 0x0004);
  }
  let time = has(0x0132);
  const xAt = at(0x8769);
  if (xAt !== undefined) {
    time = time || entries(u32(xAt)).some(([k]) => k === 0x9003 ||
      k === 0x9004);
  }
  return { orientation, gps, camera: has(0x010f) || has(0x0110), time };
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
    if (marker === 0xd9) return null; // EOI before any scan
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
      orientation = tiffFacts(b, data + EXIF.length, end).orientation;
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

/** Just past the first end-of-image marker after the scan header. */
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
    if (type === "IEND") return concat(kept);
  }
  return null;
}

/** What a picture's metadata holds (the same walk, read only). */
export function factsOf(b: Uint8Array): TiffFacts & { xmp: boolean;
  text: boolean } {
  const out = { ...NONE, xmp: false, text: false };
  const merge = (f: TiffFacts) => {
    out.gps = out.gps || f.gps;
    out.camera = out.camera || f.camera;
    out.time = out.time || f.time;
    out.orientation = out.orientation ?? f.orientation;
  };
  if (kindOf(b) === "jpeg") {
    let at = 2;
    while (at + 4 <= b.length && b[at] === 0xff) {
      const marker = b[at + 1]!;
      if (marker === 0xff) { at += 1; continue; }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        at += 2;
        continue;
      }
      if (marker === 0xda || marker === 0xd9) break;
      const len = (b[at + 2]! << 8) | b[at + 3]!;
      const end = at + 2 + len;
      if (len < 2 || end > b.length) break;
      const data = at + 4;
      if (marker === 0xe1 && ascii(b, data, EXIF.length) === EXIF) {
        merge(tiffFacts(b, data + EXIF.length, end));
      } else if (marker === 0xe1 && ascii(b, data, XMP.length) === XMP) {
        out.xmp = true;
        const text = ascii(b, data, end - data);
        out.gps = out.gps || /exif:GPS(Latitude|Longitude)/.test(text);
      } else if (marker === 0xfe) out.text = true;
      at = end;
    }
  } else if (kindOf(b) === "png") {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let at = 8;
    while (at + 12 <= b.length) {
      const len = v.getUint32(at);
      const end = at + 12 + len;
      if (end > b.length) break;
      const type = ascii(b, at + 4, 4);
      if (type === "eXIf") merge(tiffFacts(b, at + 8, end - 4));
      if (type === "tEXt" || type === "zTXt" || type === "iTXt") {
        out.text = true;
        const head = ascii(b, at + 8, 20);
        if (head.startsWith("XML:com.adobe.xmp")) out.xmp = true;
      }
      at = end;
      if (type === "IEND") break;
    }
  }
  return out;
}

export interface PhotoReport {
  kind: PhotoKind;
  /** A position was found in the picture as picked. */
  gpsFound: boolean;
  cameraFound: boolean;
  timeFound: boolean;
  otherFound: boolean;
  /** No position is left in what is stored. */
  gpsRemoved: boolean;
  bytesBefore: number;
  bytesAfter: number;
  changed: boolean;
}

/** What was found in `before` and what is gone from `after`. */
export function reportOf(before: Uint8Array, after: Uint8Array)
  : PhotoReport {
  const a = factsOf(before);
  const z = factsOf(after);
  return { kind: kindOf(before), gpsFound: a.gps, cameraFound: a.camera,
    timeFound: a.time, otherFound: a.xmp || a.text,
    gpsRemoved: !z.gps, bytesBefore: before.length,
    bytesAfter: after.length, changed: after !== before &&
      after.length !== before.length };
}

async function readBytes(file: Blob): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === "function") {
    return new Uint8Array(await file.arrayBuffer());
  }
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => no(r.error);
    r.readAsArrayBuffer(file);
  });
}

/**
 * The file to store: the same file when it is not a JPEG or PNG or
 * has nothing to remove, else a copy without the metadata (same name,
 * type and date). Never throws: on any failure the file is returned
 * as it was.
 */
export async function stripPhoto(file: File): Promise<File> {
  try {
    const before = await readBytes(file);
    if (kindOf(before) === "other") return file;
    const after = stripPhotoBytes(before);
    if (after === before) return file;
    return new File([after as BlobPart], file.name,
      { type: file.type, lastModified: file.lastModified });
  } catch {
    return file;
  }
}

/** Every file of a pick, pictures stripped, the rest untouched. */
export const stripPhotos = (files: readonly File[]): Promise<File[]> =>
  Promise.all(files.map(stripPhoto));

export { readBytes };
