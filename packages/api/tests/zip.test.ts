import { describe, expect, it } from "vitest";
import { buildZip, dosDateTime } from "../src/export/zip";
import { readZip } from "./helpers/zip-read";

const AT = new Date("2026-03-31T21:00:00Z");
const enc = (s: string) => new TextEncoder().encode(s);

describe("buildZip", () => {
  it("round-trips two entries byte for byte, deterministically", () => {
    const entries = [{ path: "README.txt", bytes: enc("hello") },
      { path: "payslips/2026-03/a.pdf", bytes: new Uint8Array([0, 1, 255]) }];
    const zip = buildZip(entries, AT);
    const back = readZip(zip);
    expect([...back.keys()]).toEqual(entries.map((e) => e.path));
    for (const e of entries) expect(back.get(e.path)).toEqual(e.bytes);
    expect(buildZip(entries, AT)).toEqual(zip);
    expect(Buffer.from(zip.subarray(0, 4)).toString("latin1"))
      .toBe("PK\x03\x04");
  });

  it("refuses bad and repeated paths", () => {
    const one = (path: string) => buildZip([{ path, bytes: enc("x") }], AT);
    for (const bad of ["../x", "a/../b", "./a", "/a", "a b", "a//b"]) {
      expect(() => one(bad), bad).toThrow(
        expect.objectContaining({ code: "ZIP_PATH_INVALID" }));
    }
    expect(() => buildZip([{ path: "a.txt", bytes: enc("1") },
      { path: "a.txt", bytes: enc("2") }], AT)).toThrow(
      expect.objectContaining({ code: "ZIP_DUPLICATE_PATH" }));
  });

  it("dates entries in Dubai civil time", () => {
    const { time, date } = dosDateTime(AT);
    expect(date >> 9).toBe(2026 - 1980);
    expect((date >> 5) & 15).toBe(4);
    expect(date & 31).toBe(1);
    expect(time >> 11).toBe(1);
    expect((time >> 5) & 63).toBe(0);
  });
});
