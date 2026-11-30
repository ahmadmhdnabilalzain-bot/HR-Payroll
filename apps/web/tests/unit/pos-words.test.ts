// @vitest-environment node
import { describe, expect, it } from "vitest";
import { AR, EN, sayIn } from "../../src/pos/words";
import { filesUnder, readWeb } from "../helpers/files";

const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1]!).sort();

describe("till words, English and Arabic", () => {
  const keys = Object.keys(EN) as (keyof typeof EN)[];

  it("has Arabic for every key, with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual([...keys].sort());
    for (const k of keys) {
      expect(AR[k], k).not.toBe("");
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
    }
  });

  it("writes Arabic in Arabic, not a copy of the English", () => {
    const same = keys.filter((k) => AR[k] === EN[k] &&
      !/^(tax|ex)\./.test(k));
    expect(same).toEqual([]);
  });

  it("never says approved, and never uses a banned claim", () => {
    for (const k of keys) {
      expect(EN[k], k).not.toMatch(/approv/i);
      expect(EN[k], k).not.toMatch(/certif|complian|legally valid/i);
    }
    const files = filesUnder("src/pos", [".ts", ".tsx"]);
    for (const f of files) expect(readWeb(f), f).not.toMatch(/approved/i);
  });

  it("labels the card as a demo, and the receipt as a demo receipt", () => {
    expect(EN["pay.card"]).toContain("Demo terminal");
    expect(EN["rc.demo"]).toBe("Demo receipt");
    expect(EN["rc.cardAccepted"]).toMatch(/accepted by the demo terminal/i);
    expect(EN["why.declined"]).toMatch(/declined by the demo terminal/i);
    expect(EN["till.noShift"]).toBe("Open a shift to start selling");
    expect(EN["so.ask"]).toBe("Ask a manager to sign off");
    expect(EN["q.waiting"]).toBe("{n} sales saved on this till, " +
      "waiting to sync");
    expect(EN["q.sync"]).toBe("Sync now");
  });

  it("fills placeholders", () => {
    expect(sayIn("en")("till.unknown", { code: "123" })).toBe(
      "No product has the barcode 123.");
    expect(sayIn("ar")("till.unknown", { code: "123" })).toContain("123");
  });
});
