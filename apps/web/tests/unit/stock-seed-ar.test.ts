import { describe, expect, it } from "vitest";
import { dataText } from "../../src/stock/seedAr";
import { SEED_ITEMS, SEED_MOVES } from "../../src/stock/seed";
import { SEED_STATE } from "../../src/stock/seedState";

describe("stock seeded text in Arabic", () => {
  it("keeps English and typed text as it is", () => {
    expect(dataText("en", "Print room")).toBe("Print room");
    expect(dataText("ar", "my own note")).toBe("my own note");
  });
  it("has an Arabic twin for every seeded note and reference", () => {
    const seen = [
      ...SEED_ITEMS.map((i) => i.note),
      ...SEED_MOVES.flatMap((m) => [m.ref, m.note]),
      ...SEED_STATE.xfers.map((x) => x.note),
      ...SEED_STATE.res.map((r) => r.ref),
      ...SEED_STATE.counts.map((c) => c.note),
    ].filter((t) => t !== "");
    // Supplier names are data and stay.
    const data = new Set(["Gulf Janitorial", "Al Noor Stationers"]);
    const left = seen.filter(
      (t) => !data.has(t) && !/XFER-\d+/.test(t) &&
        !/[؀-ۿ]/.test(dataText("ar", t)));
    expect(left).toEqual([]);
  });
});
