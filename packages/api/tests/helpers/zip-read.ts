import { crc32 } from "node:zlib";

/**
 * Reads a stored ZIP through its central directory, checks each local
 * header against it and each CRC, and throws on any mismatch.
 */
export function readZip(bytes: Uint8Array): Map<string, Uint8Array> {
  const b = Buffer.from(bytes);
  const end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Error("no end record");
  const count = b.readUInt16LE(end + 10);
  let at = b.readUInt32LE(end + 16);
  const out = new Map<string, Uint8Array>();
  for (let i = 0; i < count; i++) {
    if (b.readUInt32LE(at) !== 0x02014b50) throw new Error("bad central");
    const crc = b.readUInt32LE(at + 16);
    const size = b.readUInt32LE(at + 20);
    const nameLen = b.readUInt16LE(at + 28);
    const local = b.readUInt32LE(at + 42);
    const name = b.subarray(at + 46, at + 46 + nameLen).toString("ascii");
    if (b.readUInt32LE(local) !== 0x04034b50) throw new Error("bad local");
    if (b.readUInt32LE(local + 14) !== crc) throw new Error("local crc");
    const lname = b.readUInt16LE(local + 26);
    const extra = b.readUInt16LE(local + 28);
    const start = local + 30 + lname + extra;
    const data = new Uint8Array(b.subarray(start, start + size));
    if (crc32(data) !== crc) throw new Error(`crc mismatch ${name}`);
    out.set(name, data);
    at += 46 + nameLen;
  }
  return out;
}
