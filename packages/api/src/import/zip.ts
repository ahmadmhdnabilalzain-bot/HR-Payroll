import { inflateRawSync } from "node:zlib";
import { ApiError } from "../http/errors";

/** Product defaults, not law: bounds on what one upload may inflate to. */
export const ZIP_LIMITS = { maxEntries: 10000, maxTotal: 52428800,
  maxRatio: 100 } as const;

export interface ZipLimits {
  maxEntries: number;
  maxTotal: number;
  maxRatio: number;
}

interface Entry {
  name: string;
  flags: number;
  method: number;
  compSize: number;
  size: number;
  local: number;
}

const tooComplex = () => new ApiError("IMPORT_FILE_TOO_COMPLEX",
  "The workbook is too large or too complex to read.");
const broken = () => new ApiError("IMPORT_PARSE_FAILED",
  "The workbook could not be read.", { line: "0" });

function view(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** The end-of-central-directory record, searched from the end. */
function eocd(v: DataView): number {
  const min = Math.max(0, v.byteLength - 22 - 65535);
  for (let i = v.byteLength - 22; i >= min; i--) {
    if (v.getUint32(i, true) === 0x06054b50) return i;
  }
  throw broken();
}

function readEntries(bytes: Uint8Array, limits: ZipLimits): Entry[] {
  const v = view(bytes);
  const end = eocd(v);
  const count = v.getUint16(end + 10, true);
  if (count > limits.maxEntries) throw tooComplex();
  let at = v.getUint32(end + 16, true);
  const out: Entry[] = [];
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) {
      throw broken();
    }
    const nameLen = v.getUint16(at + 28, true);
    const skip = nameLen + v.getUint16(at + 30, true) +
      v.getUint16(at + 32, true);
    out.push({ flags: v.getUint16(at + 8, true),
      method: v.getUint16(at + 10, true),
      compSize: v.getUint32(at + 20, true),
      size: v.getUint32(at + 24, true),
      local: v.getUint32(at + 42, true),
      name: new TextDecoder().decode(bytes.subarray(at + 46,
        at + 46 + nameLen)) });
    at += 46 + skip;
  }
  return out;
}

function dataOf(bytes: Uint8Array, e: Entry): Uint8Array {
  const v = view(bytes);
  if (e.local + 30 > bytes.length ||
    v.getUint32(e.local, true) !== 0x04034b50) throw broken();
  const start = e.local + 30 + v.getUint16(e.local + 26, true) +
    v.getUint16(e.local + 28, true);
  if (start + e.compSize > bytes.length) throw broken();
  return bytes.subarray(start, start + e.compSize);
}

function inflate(data: Uint8Array, e: Entry, room: number,
  limits: ZipLimits): Uint8Array {
  const cap = Math.max(1, Math.min(room,
    Math.max(1, e.compSize) * limits.maxRatio));
  if (e.method === 0) {
    if (data.length > cap) throw tooComplex();
    return data;
  }
  if (e.method !== 8) throw broken();
  try {
    return new Uint8Array(inflateRawSync(data, { maxOutputLength: cap }));
  } catch (err) {
    if (err instanceof RangeError) throw tooComplex();
    throw broken();
  }
}

/**
 * Reads a zip from its central directory (stored and deflate only).
 * Declared or actual totals above `maxTotal`, or one entry inflating
 * above `maxRatio` times its compressed size, are refused as too
 * complex; encrypted entries as encrypted.
 */
export function readZip(bytes: Uint8Array, limits: ZipLimits = ZIP_LIMITS)
  : Map<string, Uint8Array> {
  const entries = readEntries(bytes, limits);
  if (entries.some((e) => (e.flags & 1) === 1 ||
    e.name === "EncryptionInfo")) {
    throw new ApiError("IMPORT_FILE_ENCRYPTED",
      "The workbook is password protected. Remove the password first.");
  }
  const declared = entries.reduce((n, e) => n + e.size, 0);
  if (declared > limits.maxTotal) throw tooComplex();
  const out = new Map<string, Uint8Array>();
  let total = 0;
  for (const e of entries) {
    if (e.name.endsWith("/")) continue;
    const data = inflate(dataOf(bytes, e), e, limits.maxTotal - total,
      limits);
    total += data.length;
    if (total > limits.maxTotal) throw tooComplex();
    out.set(e.name, data);
  }
  return out;
}
