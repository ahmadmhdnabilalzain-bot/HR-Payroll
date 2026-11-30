import { describe, expect, it } from "vitest";
import {
  factsOf,
  reportOf,
  stripPhoto,
  stripPhotoBytes,
} from "../../src/photo-privacy/strip";

const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const seg = (marker: number, body: number[]) =>
  [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
const u16 = (n: number) => [n >> 8, n & 255];
const u32 = (n: number) => [0, 0, n >> 8, n & 255];

/** Big-endian TIFF with Make, orientation, Exif IFD (time) and GPS. */
function tiff(orientation: number): number[] {
  // IFD0 at 8: 4 entries -> 2 + 48 + 4 = 54 bytes, ends at 62.
  const exifAt = 62; // 1 entry: 2 + 12 + 4 = 18
  const gpsAt = 80; // 2 entries: 2 + 24 + 4 = 30
  const e = (tag: number, type: number, n: number, v: number[]) =>
    [...u16(tag), ...u16(type), ...u32(n), ...v];
  return [0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
    ...u16(4),
    ...e(0x010f, 2, 4, enc("Zarq")),
    ...e(0x0112, 3, 1, [...u16(orientation), 0, 0]),
    ...e(0x8769, 4, 1, u32(exifAt)),
    ...e(0x8825, 4, 1, u32(gpsAt)),
    0, 0, 0, 0,
    ...u16(1), ...e(0x9003, 2, 4, enc("2026")), 0, 0, 0, 0,
    ...u16(2), ...e(0x0002, 5, 3, u32(0)), ...e(0x0004, 5, 3, u32(0)),
    0, 0, 0, 0];
}

const SCAN = [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd0, 0x78, 0x9a];

function jpeg(orientation = 1): Uint8Array {
  return Uint8Array.from([0xff, 0xd8,
    ...seg(0xe0, [...enc("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, [...enc("Exif\0\0"), ...tiff(orientation)]),
    ...seg(0xe1, [...enc("http://ns.adobe.com/xap/1.0/\0"),
      ...enc("<x exif:GPSLatitude='1'/>")]),
    ...seg(0xe2, [...enc("ICC_PROFILE\0"), 1, 1, 9, 9]),
    ...seg(0xfe, enc("hello comment")),
    ...seg(0xdb, [0, 1, 2, 3]),
    ...seg(0xda, [1, 1, 0, 0, 63, 0]),
    ...SCAN, 0xff, 0xd9, ...enc("TRAILER-EXIF")]);
}

const has = (b: Uint8Array, s: string) =>
  Buffer.from(b).includes(Buffer.from(s, "latin1"));

describe("photo-privacy strip: JPEG", () => {
  it("finds the location, camera and time, then removes them", () => {
    const before = jpeg();
    const f = factsOf(before);
    expect(f).toMatchObject({ gps: true, camera: true, time: true,
      xmp: true, text: true });
    const after = stripPhotoBytes(before);
    expect(has(after, "Exif")).toBe(false);
    expect(has(after, "xap")).toBe(false);
    expect(has(after, "hello comment")).toBe(false);
    expect(has(after, "TRAILER")).toBe(false);
    expect(factsOf(after)).toMatchObject({ gps: false, camera: false,
      time: false, xmp: false, text: false });
    expect(has(after, "JFIF")).toBe(true);
    expect(has(after, "ICC_PROFILE")).toBe(true);
    const r = reportOf(before, after);
    expect(r).toMatchObject({ gpsFound: true, gpsRemoved: true,
      cameraFound: true, timeFound: true, changed: true });
    expect(r.bytesAfter).toBeLessThan(r.bytesBefore);
  });
  it("leaves the picture data identical", () => {
    const after = stripPhotoBytes(jpeg());
    const scan = Uint8Array.from([0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0,
      ...SCAN, 0xff, 0xd9]);
    expect(Buffer.from(after).includes(Buffer.from(scan))).toBe(true);
  });
  it("keeps a non-default orientation, drops a default one", () => {
    expect(factsOf(stripPhotoBytes(jpeg(6))).orientation).toBe(6);
    expect(factsOf(stripPhotoBytes(jpeg(1))).orientation).toBeNull();
  });
  it("is idempotent", () => {
    const once = stripPhotoBytes(jpeg(6));
    expect(stripPhotoBytes(once)).toEqual(once);
  });
  it("returns a truncated file unchanged", () => {
    const cut = jpeg().subarray(0, 40);
    expect(stripPhotoBytes(cut)).toBe(cut);
  });
});

describe("photo-privacy strip: PNG and others", () => {
  const chunk = (type: string, body: number[]) =>
    [...u32(body.length).map((_, i) => (i < 2 ? 0 : u32(body.length)[i]!)),
      ...enc(type), ...body, 0, 0, 0, 0];
  const png = (): Uint8Array => Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk("IHDR", [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    ...chunk("tEXt", enc("Comment\0secret place")),
    ...chunk("eXIf", tiff(1)),
    ...chunk("tIME", [7, 234, 11, 30, 1, 2, 3]),
    ...chunk("IDAT", [1, 2, 3, 4]),
    ...chunk("IEND", [])]);
  it("drops text, EXIF and time chunks and keeps the rest", () => {
    const before = png();
    expect(factsOf(before).gps).toBe(true);
    const after = stripPhotoBytes(before);
    for (const t of ["tEXt", "eXIf", "tIME", "secret"]) {
      expect(has(after, t)).toBe(false);
    }
    expect(has(after, "IDAT")).toBe(true);
    expect(has(after, "IEND")).toBe(true);
    expect(reportOf(before, after).gpsRemoved).toBe(true);
    expect(stripPhotoBytes(after)).toEqual(after);
  });
  it("leaves a PDF untouched", () => {
    const pdf = Uint8Array.from(enc("%PDF-1.4 Exif GPS"));
    expect(stripPhotoBytes(pdf)).toBe(pdf);
    expect(reportOf(pdf, pdf).kind).toBe("other");
  });
  it("stripPhoto returns a File without metadata, same name", async () => {
    const f = new File([jpeg() as BlobPart], "a.jpg",
      { type: "image/jpeg", lastModified: 5 });
    const out = await stripPhoto(f);
    expect(out.name).toBe("a.jpg");
    expect(out.type).toBe("image/jpeg");
    expect(out.size).toBeLessThan(f.size);
    const pdf = new File(["%PDF"], "a.pdf", { type: "application/pdf" });
    expect(await stripPhoto(pdf)).toBe(pdf);
  });
});
