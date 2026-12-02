import { describe, expect, it } from "vitest";
import { bucketOf, type BucketCounts } from "../src/wpe-expiry";
import { BAND_BUCKETS, bandCount, inBand } from "../src/expiry-bands";

/**
 * The bands on Documents expiring and on Home: one rule, no overlap.
 * Boundaries: expired yesterday, due today, day 30, day 31, day 60,
 * day 61, day 90, day 91.
 */
describe("expiry bands: one rule, no overlap", () => {
  it("places each boundary in its band", () => {
    const cases: [number, string][] = [
      [-1, "expired"], [0, "30"], [30, "30"], [31, "60"], [60, "60"],
      [61, "90"], [90, "90"], [91, "later"],
    ];
    for (const [days, band] of cases) {
      expect(bucketOf(days), `day ${days}`).toBe(band);
    }
  });

  it("never puts a paper in two named bands", () => {
    for (let days = -400; days <= 400; days++) {
      const hits = (["expired", "30", "60", "90"] as const)
        .filter((b) => bucketOf(days) === b);
      expect(hits.length, `day ${days}`).toBeLessThanOrEqual(1);
    }
  });

  it("sums the named bands for a total (the Home figures)", () => {
    const c: BucketCounts = { expired: 4, "30": 8, "60": 6, "90": 6 };
    expect(bandCount(c, "expired")).toBe(4);
    expect(bandCount(c, "30")).toBe(8);
    expect(bandCount(c, "60")).toBe(6);
    expect(bandCount(c, "90")).toBe(6);
    expect(bandCount(c, "due-30")).toBe(12);
    expect(bandCount(c, "due-60")).toBe(18);
  });

  it("keeps the total views to the bands they name", () => {
    expect(BAND_BUCKETS["due-30"]).toEqual(["expired", "30"]);
    expect(BAND_BUCKETS["due-60"]).toEqual(["expired", "30", "60"]);
    expect(inBand("due-60", { bucket: "90" })).toBe(false);
    expect(inBand("due-60", { bucket: "later" })).toBe(false);
    expect(inBand("due-30", { bucket: "expired" })).toBe(true);
  });
});
