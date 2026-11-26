import { crc32 } from "node:zlib";
import { CodedError } from "../coded-error";

/**
 * A stored (uncompressed) ZIP writer: no dependency, no ZIP64, UTF-8
 * flag off (paths are ASCII by rule). Deterministic: the same entries
 * and time give the same bytes (Plan 11 Ruling 16).
 */
export interface ZipEntry {
  path: string;
  bytes: Uint8Array;
}

const PATH = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;
const MAX_32 = 0xffffffff;
const DUBAI_MS = 4 * 3600 * 1000;

function checkPaths(entries: ZipEntry[]): void {
  const seen = new Set<string>();
  for (const e of entries) {
    const dots = e.path.split("/").some((s) => s === "." || s === "..");
    if (!PATH.test(e.path) || dots) {
      throw new CodedError("ZIP_PATH_INVALID", "zip path is not allowed",
        { path: e.path });
    }
    if (seen.has(e.path)) {
      throw new CodedError("ZIP_DUPLICATE_PATH", "zip path repeats",
        { path: e.path });
    }
    seen.add(e.path);
  }
}

/** DOS time and date of the Dubai civil time of `at`. */
export function dosDateTime(at: Date): { time: number; date: number } {
  const d = new Date(at.getTime() + DUBAI_MS);
  const time = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) |
    Math.floor(d.getUTCSeconds() / 2);
  const date = ((d.getUTCFullYear() - 1980) << 9) |
    ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  return { time, date };
}

interface Prepared {
  name: Buffer;
  bytes: Uint8Array;
  crc: number;
  offset: number;
}

function header(sig: number, size: number): Buffer {
  const b = Buffer.alloc(size);
  b.writeUInt32LE(sig, 0);
  return b;
}

function localHeader(p: Prepared, t: { time: number; date: number })
  : Buffer {
  const b = header(0x04034b50, 30);
  b.writeUInt16LE(10, 4);
  b.writeUInt16LE(t.time, 10);
  b.writeUInt16LE(t.date, 12);
  b.writeUInt32LE(p.crc, 14);
  b.writeUInt32LE(p.bytes.length, 18);
  b.writeUInt32LE(p.bytes.length, 22);
  b.writeUInt16LE(p.name.length, 26);
  return b;
}

function centralHeader(p: Prepared, t: { time: number; date: number })
  : Buffer {
  const b = header(0x02014b50, 46);
  b.writeUInt16LE(20, 4);
  b.writeUInt16LE(10, 6);
  b.writeUInt16LE(t.time, 12);
  b.writeUInt16LE(t.date, 14);
  b.writeUInt32LE(p.crc, 16);
  b.writeUInt32LE(p.bytes.length, 20);
  b.writeUInt32LE(p.bytes.length, 24);
  b.writeUInt16LE(p.name.length, 28);
  b.writeUInt32LE(p.offset, 42);
  return b;
}

function endRecord(count: number, size: number, offset: number): Buffer {
  const b = header(0x06054b50, 22);
  b.writeUInt16LE(count, 8);
  b.writeUInt16LE(count, 10);
  b.writeUInt32LE(size, 12);
  b.writeUInt32LE(offset, 16);
  return b;
}

function tooLarge(): CodedError {
  return new CodedError("ZIP_TOO_LARGE", "zip needs ZIP64, not supported");
}

/** The ZIP file bytes of `entries`, in the given order. */
export function buildZip(entries: ZipEntry[], at: Date): Uint8Array {
  checkPaths(entries);
  if (entries.length > 0xffff) throw tooLarge();
  const t = dosDateTime(at);
  const parts: Buffer[] = [];
  const prepared: Prepared[] = [];
  let offset = 0;
  for (const e of entries) {
    const p = { name: Buffer.from(e.path, "ascii"), bytes: e.bytes,
      crc: crc32(e.bytes), offset };
    prepared.push(p);
    parts.push(localHeader(p, t), p.name, Buffer.from(p.bytes));
    offset += 30 + p.name.length + p.bytes.length;
    if (offset > MAX_32) throw tooLarge();
  }
  const central = prepared.flatMap((p) => [centralHeader(p, t), p.name]);
  const size = central.reduce((n, b) => n + b.length, 0);
  if (offset + size > MAX_32) throw tooLarge();
  const end = endRecord(prepared.length, size, offset);
  return new Uint8Array(Buffer.concat([...parts, ...central, end]));
}
