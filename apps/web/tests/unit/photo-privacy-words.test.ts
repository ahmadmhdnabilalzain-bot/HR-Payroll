import { describe, expect, it } from "vitest";
import { WORDS } from "../../src/photo-privacy/words";
import { reducePhoto, PHOTO_INITIAL } from "../../src/photo-privacy/state";

const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1]).sort();

describe("photo-privacy words and log", () => {
  it("has Arabic for every string with the same placeholders", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS)) {
      expect(ar.length, k).toBeGreaterThan(0);
      expect(holes(ar), k).toEqual(holes(en));
      expect(/approved|\bpdpl\b|certif|complian/i.test(en), k).toBe(false);
    }
  });
  it("appends count lines with no name or picture", () => {
    const line = { on: "2026-11-30", role: "hr", gpsFound: true,
      bytesBefore: 10, bytesAfter: 5 };
    const s = reducePhoto(PHOTO_INITIAL, { type: "photo-stripped", line });
    const t = reducePhoto(s, { type: "photo-stripped", line });
    expect(t.photoLog.map((l) => l.seq)).toEqual([1, 2]);
    expect(Object.keys(t.photoLog[0]!).sort()).toEqual(["bytesAfter",
      "bytesBefore", "gpsFound", "on", "role", "seq"]);
  });
});
