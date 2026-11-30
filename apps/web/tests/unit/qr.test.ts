import { describe, expect, it } from "vitest";
import { qrModules, qrPath } from "../../src/ui/qr";
import fixtures from "./qr-fixtures.json";

/**
 * The encoder is pinned against a reference encoder (the python
 * `qrcode` package, level M, byte mode) for fixed inputs and masks:
 * every module must match, so the code a phone reads is the code the
 * standard describes. Versions 1, 3, 5, 7 and 9 cover the one-block,
 * two-block, version-info and uneven-block layouts.
 */
describe("qr encoder", () => {
  for (const f of fixtures) {
    it(`matches the reference for v${f.version}, mask ${f.mask}`, () => {
      const rows = qrModules(f.parts.join(""), f.mask)
        .map((r) => r.map((c) => c ? "1" : "0").join(""));
      expect(rows).toEqual(f.rows);
    });
  }

  it("picks a mask by itself and stays square and odd-sized", () => {
    const m = qrModules("https://example.org/verify/XYZ");
    expect(m.length).toBe(m[0]?.length);
    expect(m.length % 4).toBe(1);
  });

  it("draws the three finder patterns", () => {
    const m = qrModules("HELLO");
    const n = m.length;
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) {
      expect(m[y]![x]).toBe(true);
      expect(m[y + 3]![x + 3]).toBe(true);
      expect(m[y + 1]![x + 1]).toBe(false);
    }
  });

  it("refuses text that does not fit", () => {
    expect(() => qrModules("a".repeat(300))).toThrow();
  });

  it("gives a path with the quiet zone", () => {
    const { d, size } = qrPath("HELLO");
    expect(size).toBe(21 + 8);
    expect(d.startsWith("M")).toBe(true);
  });
});
