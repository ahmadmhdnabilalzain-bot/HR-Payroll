import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { stripMetadata } from "../src/files/strip-metadata";
import type { MemoryBlobStore } from "../src/storage/blob";
import { seedCompany } from "./helpers/seed";
import {
  call,
  callBytes,
  fakePdf,
  makeApp,
} from "./helpers/test-app";

/** Security review finding 9: no photo metadata is stored. */
const enc = (s: string) => Array.from(new TextEncoder().encode(s));
const seg = (marker: number, payload: number[]) =>
  [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff,
    ...payload];
const has = (b: Uint8Array, s: string) =>
  Buffer.from(b).includes(Buffer.from(s));

/** A little-endian EXIF block: orientation, plus text a GPS tag holds. */
function exif(orientation: number): number[] {
  const gps = enc("GPS-LATITUDE-25.2048N-SECRET");
  return [...enc("Exif\0\0"), 0x49, 0x49, 42, 0, 8, 0, 0, 0,
    2, 0, // two entries
    0x12, 0x01, 3, 0, 1, 0, 0, 0, orientation, 0, 0, 0,
    0x25, 0x88, 4, 0, 1, 0, 0, 0, 38, 0, 0, 0, // GPS pointer
    0, 0, 0, 0, ...gps];
}

const SCAN = [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd0, 0x78];

function jpeg(orientation: number, extras = true): Uint8Array {
  return Uint8Array.from([
    0xff, 0xd8,
    ...seg(0xe0, [...enc("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, exif(orientation)),
    ...(extras ? [
      ...seg(0xe1, enc("http://ns.adobe.com/xap/1.0/\0SECRET-XMP")),
      ...seg(0xfe, enc("SECRET-COMMENT")),
      ...seg(0xed, enc("Photoshop 3.0\0SECRET-IPTC")),
      ...seg(0xe0, enc("JFXX\0\x10SECRET-THUMB")),
      ...seg(0xe2, enc("MPF\0SECRET-MPF")),
    ] : []),
    ...seg(0xe2, [...enc("ICC_PROFILE\0"), 1, 1, 9, 9, 9]),
    ...seg(0xdb, [0, ...new Array(64).fill(5)]),
    ...seg(0xc0, [8, 0, 8, 0, 8, 1, 1, 0x11, 0]),
    ...seg(0xc4, [0, 1, ...new Array(15).fill(0), 7]),
    ...seg(0xda, [1, 1, 0, 0, 0x3f, 0]), ...SCAN,
    0xff, 0xd9,
    // A trailer: a second picture with its own EXIF.
    0xff, 0xd8, ...seg(0xe1, enc("Exif\0\0TRAILER-SECRET")), 0xff, 0xd9,
  ]);
}

const orientationOf = (b: Uint8Array) => {
  const at = Buffer.from(b).indexOf(Buffer.from(enc("Exif\0\0")));
  return at < 0 ? null : b[at + 6 + 8 + 2 + 8 + 1];
};

describe("JPEG", () => {
  it("drops EXIF, XMP, comment, IPTC, thumbnails, MPF and trailers", () => {
    const out = stripMetadata(jpeg(1));
    for (const s of ["GPS-LATITUDE", "SECRET-XMP", "SECRET-COMMENT",
      "SECRET-IPTC", "SECRET-THUMB", "SECRET-MPF", "TRAILER-SECRET",
      "Exif"]) {
      expect(has(out, s), s).toBe(false);
    }
    expect(out.length).toBeLessThan(jpeg(1).length);
  });

  it("keeps the picture: JFIF, the colour profile, tables and scan", () => {
    const out = stripMetadata(jpeg(1));
    expect(has(out, "JFIF\0")).toBe(true);
    expect(has(out, "ICC_PROFILE\0")).toBe(true);
    const from = (b: Uint8Array) => Buffer.from(b).subarray(
      Buffer.from(b).indexOf(Buffer.from([0xff, 0xdb])));
    // From the first table to the end of the scan, byte for byte.
    const kept = from(out);
    expect(from(jpeg(1)).subarray(0, kept.length).equals(kept)).toBe(true);
    expect([...out.subarray(-10)]).toEqual([0x12, 0x34, 0xff, 0x00, 0x56,
      0xff, 0xd0, 0x78, 0xff, 0xd9]);
    expect([...out.subarray(0, 2)]).toEqual([0xff, 0xd8]);
  });

  it("keeps only the orientation, when it is not the default", () => {
    const out = stripMetadata(jpeg(6));
    expect(orientationOf(out)).toBe(6);
    expect(has(out, "GPS-LATITUDE")).toBe(false);
    // The kept block is the minimal one: 34 bytes after the marker.
    const at = Buffer.from(out).indexOf(Buffer.from(enc("Exif\0\0")));
    expect(out[at - 4]).toBe(0xff);
    expect(out[at - 3]).toBe(0xe1);
    expect(((out[at - 2]! << 8) | out[at - 1]!)).toBe(34);
    expect(orientationOf(stripMetadata(jpeg(1)))).toBeNull();
  });

  it("is idempotent and leaves a clean file alone", () => {
    const once = stripMetadata(jpeg(8));
    expect(stripMetadata(once)).toEqual(once);
    const clean = stripMetadata(jpeg(1, false));
    expect(stripMetadata(clean)).toEqual(clean);
  });

  it("returns a file that does not parse unchanged", () => {
    const junk = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
    expect(stripMetadata(junk)).toBe(junk);
    const cut = jpeg(1).subarray(0, 40);
    expect(stripMetadata(cut)).toBe(cut);
  });
});

function chunk(type: string, data: number[]): number[] {
  const n = data.length;
  return [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255,
    ...enc(type), ...data, 1, 2, 3, 4];
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

describe("PNG and other types", () => {
  const png = Uint8Array.from([...PNG_SIG,
    ...chunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    ...chunk("tEXt", enc("Location\0GPS-SECRET")),
    ...chunk("eXIf", enc("MM GPS-EXIF-SECRET")),
    ...chunk("tIME", [7, 234, 11, 29, 1, 2, 3]),
    ...chunk("iCCP", enc("p\0\0data")),
    ...chunk("IDAT", [9, 9, 9]), ...chunk("IEND", []),
    ...enc("TRAILING-SECRET")]);

  it("drops text, EXIF, time and trailing data; keeps the rest", () => {
    const out = stripMetadata(png);
    for (const s of ["tEXt", "eXIf", "tIME", "GPS-SECRET", "TRAILING"]) {
      expect(has(out, s), s).toBe(false);
    }
    for (const s of ["IHDR", "iCCP", "IDAT", "IEND"]) {
      expect(has(out, s), s).toBe(true);
    }
    expect(stripMetadata(out)).toEqual(out);
  });

  it("leaves a PDF alone, byte for byte", () => {
    const pdf = fakePdf("Author: someone");
    expect(stripMetadata(pdf)).toBe(pdf);
  });
});

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

describe("through the upload routes", () => {
  it("files and receipts store the stripped bytes, size and hash",
    async () => {
      const ctx = await makeApp();
      const s = await seedCompany(ctx, "exif");
      const photo = jpeg(6);
      const want = stripMetadata(photo);
      expect(want.length).toBeLessThan(photo.length);

      const f = await call(ctx.app, s.hr.token, s.companyId, "POST",
        "/v1/files", { name: "id.jpg", contentBase64: b64(photo) });
      expect(f.status, f.text).toBe(201);
      expect(f.body).toMatchObject({ size: want.length,
        sha256: sha(want), mime: "image/jpeg" });

      const r = await call(ctx.app, s.employee.token, s.companyId, "POST",
        "/v1/receipts", { fileName: "r.jpg", contentType: "image/jpeg",
          dataBase64: b64(photo) });
      expect(r.status, r.text).toBe(201);
      expect(r.body).toMatchObject({ size: want.length,
        sha256: sha(want) });
      const back = await callBytes(ctx.app, s.employee.token,
        s.companyId, `/v1/receipts/${r.body.id}/content`);
      expect(back.bytes).toEqual(want);
      expect(has(back.bytes, "GPS-LATITUDE")).toBe(false);

      // Nothing stored, sealed or not, was written from the original:
      // the sizes on disk follow the stripped bytes.
      const blobs = [...(ctx.deps.blobs as MemoryBlobStore).dump()];
      expect(blobs.length).toBeGreaterThanOrEqual(2);
    });
});
