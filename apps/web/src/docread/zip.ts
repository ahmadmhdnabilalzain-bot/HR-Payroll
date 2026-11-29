import { crc32 } from "../lib/xlsx";
import { inflate as browserInflate, type Inflate } from "./inflate";

/**
 * A small zip reader for bundles of documents: the central directory is
 * read, entries are stored or deflated, every CRC is checked. Caps keep
 * a small file from growing without bound. Refused, and listed with the
 * reason: encrypted entries, ZIP64, nested zips, other methods, names
 * that climb out of the folder, entries over the size caps.
 */
export const ZIP_MAX_ENTRIES = 40;
export const ZIP_MAX_ENTRY = 12 * 1024 * 1024;
export const ZIP_MAX_TOTAL = 40 * 1024 * 1024;

export interface ZipFile { name: string; bytes: Uint8Array }
export interface ZipSkip { name: string; why: string }
export type ZipRead =
  | { ok: true; files: ZipFile[]; skipped: ZipSkip[] }
  | { ok: false; message: string };

export const isZip = (b: Uint8Array): boolean =>
  b.length > 3 && b[0] === 0x50 && b[1] === 0x4b &&
  (b[2] === 0x03 || b[2] === 0x05);

const unsafeName = (n: string): boolean => n.startsWith("/") ||
  n.includes("\\") || /(^|\/)\.\.(\/|$)/.test(n) || /^[A-Za-z]:/.test(n) ||
  n.includes("\0");

const NOISE = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$)/;

export async function readZip(bytes: Uint8Array,
  inflate: Inflate = browserInflate): Promise<ZipRead> {
  if (bytes.length < 22) return { ok: false, message: "Not a zip file." };
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66_000);
    i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return { ok: false, message: "Not a zip file." };
  const count = v.getUint16(eocd + 10, true);
  const cdSize = v.getUint32(eocd + 12, true);
  let at = v.getUint32(eocd + 16, true);
  if (count === 0xffff || cdSize === 0xffffffff || at === 0xffffffff) {
    return { ok: false, message: "Large (ZIP64) zip files are not read." };
  }
  if (count > ZIP_MAX_ENTRIES) return { ok: false,
    message: `The zip holds more than ${ZIP_MAX_ENTRIES} files.` };
  const files: ZipFile[] = [];
  const skipped: ZipSkip[] = [];
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) {
      return { ok: false, message: "The zip's directory is damaged." };
    }
    const flags = v.getUint16(at + 8, true);
    const method = v.getUint16(at + 10, true);
    const crc = v.getUint32(at + 16, true);
    const csize = v.getUint32(at + 20, true);
    const usize = v.getUint32(at + 24, true);
    const nameLen = v.getUint16(at + 28, true);
    const extraLen = v.getUint16(at + 30, true);
    const commentLen = v.getUint16(at + 32, true);
    const local = v.getUint32(at + 42, true);
    const name = new TextDecoder(flags & 0x800 ? "utf-8" : "latin1")
      .decode(bytes.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + extraLen + commentLen;
    const skip = (why: string): void => { skipped.push({ name, why }); };
    if (name.endsWith("/") || NOISE.test(name)) continue;
    if (unsafeName(name)) { skip("the name leaves the folder"); continue; }
    if (flags & 1) { skip("encrypted"); continue; }
    if (csize === 0xffffffff || usize === 0xffffffff) {
      skip("ZIP64 entry"); continue;
    }
    if (method !== 0 && method !== 8) { skip("unsupported method"); continue; }
    if (usize > ZIP_MAX_ENTRY) { skip("larger than 12 MB"); continue; }
    if (total + usize > ZIP_MAX_TOTAL) { skip("the bundle is too large");
      continue; }
    if (/\.zip$/i.test(name)) { skip("nested zip"); continue; }
    if (local + 30 > bytes.length ||
      v.getUint32(local, true) !== 0x04034b50) {
      skip("damaged"); continue;
    }
    const start = local + 30 + v.getUint16(local + 26, true) +
      v.getUint16(local + 28, true);
    if (start + csize > bytes.length) { skip("damaged"); continue; }
    const raw = bytes.subarray(start, start + csize);
    let data: Uint8Array;
    try {
      data = method === 0 ? raw : await inflate(raw, "deflate-raw",
        Math.min(usize, ZIP_MAX_ENTRY));
    } catch { skip("damaged"); continue; }
    if (data.length !== usize || (crc32(data) >>> 0) !== crc) {
      skip("damaged"); continue;
    }
    total += usize;
    files.push({ name, bytes: data });
  }
  if (isZip(bytes) && files.length === 0 && skipped.length === 0) {
    return { ok: false, message: "The zip holds no files." };
  }
  return { ok: true, files, skipped };
}
