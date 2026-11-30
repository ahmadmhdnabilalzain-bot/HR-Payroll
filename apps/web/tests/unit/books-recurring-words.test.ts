import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/books/recurring/areas";
import { WORDS, whyKey, type WordKey }
  from "../../src/books/recurring/words";

const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the recurring journals' words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
  });

  it("uses the app's decision words and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|filing-ready/i);
  });

  it("says every rule code the rules can return", () => {
    const rules = readFileSync(join(__dirname, "..", "..", "src", "books",
      "recurring", "rules.ts"), "utf8");
    const codes = [...rules.matchAll(/"(rec-[a-z-]+)"/g)]
      .map((m) => m[1]!);
    const probs = ["no-name", "no-reason", "no-memo", "bad-frequency",
      "bad-start", "bad-end", "end-before-start", "bad-day", "unbalanced"]
      .map((p) => `rec-${p}`);
    for (const c of new Set([...codes, ...probs])) {
      expect([c, whyKey(c) !== null]).toEqual([c, true]);
    }
  });

  it("keeps IT out and is named in both languages", () => {
    for (const a of AREAS) {
      expect(a.id).toBe("books.recurring");
      expect([a.noIt, a.roles]).toEqual([true, ["hr", "gm"]]);
      expect(a.label.en !== "" && a.label.ar !== "").toBe(true);
    }
  });
});
