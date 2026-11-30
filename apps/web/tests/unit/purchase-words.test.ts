import { describe, expect, it } from "vitest";
import { AR, EN, type WordKey } from "../../src/purchase/words";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * Purchase's words and source, checked as data: English and Arabic
 * have the same keys and the same {placeholders}; no "approved", no
 * "bank" on screen, no Keka; lines of at most 80 characters; no clock
 * read; the ledger reached only through types; stock only via ports.
 */
const keys = Object.keys(EN) as WordKey[];
const holes = (t: string): string[] =>
  [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
const FILES = filesUnder("src/purchase", [".ts", ".tsx", ".css"]);

describe("purchase words", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(AR).sort()).toEqual([...keys].sort());
    expect(keys.length).toBeGreaterThan(100);
  });

  it("has the same placeholders in each language", () => {
    for (const k of keys) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
  });

  it("never says approved, bank or Keka", () => {
    for (const k of keys) {
      for (const v of [EN[k], AR[k]]) {
        expect(v).not.toMatch(/approved/i);
        expect(v).not.toMatch(/keka/i);
      }
      expect(EN[k]).not.toMatch(/\bbank\b/i);
    }
  });

  it("has no empty English and no untranslated Arabic", () => {
    for (const k of keys) {
      expect(EN[k].trim()).not.toBe("");
      // Only a value made of placeholders and marks may be the same.
      const bare = EN[k].replace(/\{\w+\}/g, "").replace(/[\s.,:;()/-]/g,
        "");
      if (bare !== "") expect([k, AR[k]]).not.toEqual([k, EN[k]]);
    }
  });
});

describe("purchase source", () => {
  it("is read from disk", () => {
    expect(FILES.length).toBeGreaterThan(20);
  });

  it("keeps every line at 80 characters or fewer", () => {
    const long = FILES.flatMap((f) => readWeb(f).split("\n")
      .flatMap((l, i) => [...l].length > 80 ? [`${f}:${i + 1}`] : []));
    expect(long).toEqual([]);
  });

  it("never reads the machine's clock", () => {
    for (const f of FILES) {
      const src = readWeb(f);
      expect([f, src.includes("Date.now(")]).toEqual([f, false]);
      expect([f, src.includes("new Date(")]).toEqual([f, false]);
    }
  });

  it("imports the ledger's books and derive only as types", () => {
    const value = new RegExp("^import\\s+(?!type\\b)[^;]*from\\s+" +
      "\"\\.\\./ledger/(books|derive)\"", "m");
    for (const f of FILES) {
      expect([f, value.test(readWeb(f))]).toEqual([f, false]);
    }
  });

  it("reaches stock only through ports.ts", () => {
    const stock = /from\s+"\.\.\/stock[/"]/;
    for (const f of FILES) {
      if (f.endsWith("/ports.ts")) continue;
      expect([f, stock.test(readWeb(f))]).toEqual([f, false]);
    }
  });
});
