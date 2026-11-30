import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/insights/areas";
import { WORDS, say, type WordKey } from "../../src/insights/words";
import { LAYOUTS } from "../../src/insights/csv";

const OWN = join(__dirname, "..", "..", "src", "insights");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the insights words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("writes the Arabic in Arabic letters (names of platforms aside) " +
    "and marks it for review", () => {
    const names =
      /^p\.(linkedin|instagram|facebook|youtube|tiktok|snapchat|x)$/;
    for (const [key, [, ar]] of pairs) {
      const bare = ar.replace(/\{\w+\}/g, "").replace(/[^\p{L}]/gu, "");
      if (names.test(key) || bare === "") continue;
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    for (const f of ["words.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
    }
  });

  it("uses the app's decision words and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|lawful|gdpr/i);
    expect(all).not.toMatch(/\bAED\b|\bprice/i);
  });

  it("names no client and no brand in code, and no clock", () => {
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .map(file).join("\n");
    expect(code).not.toMatch(/Zarqan|Najma|Mirsal|El Nilein|Keka/i);
    expect(code).not.toMatch(/new Date\(\s*\)|Date\.now\(/);
    const bad = /\bfetch\(|XMLHttpRequest|sendBeacon|document\.cookie/;
    expect(code).not.toMatch(bad);
  });

  it("fills its holes", () => {
    expect(say("en", "r.source", { source: "a", owner: "b", rows: 1,
      from: "x", to: "y" })).not.toMatch(/\{/);
    expect(say("ar", "i.imported", { n: 3, owner: "b" }))
      .not.toMatch(/\{/);
  });

  it("gives every problem code a word, and the layouts name columns", () => {
    for (const code of ["INS_EMPTY_FILE", "INS_NO_ROWS", "INS_BAD_DATE",
      "INS_PERSON_COLUMN", "INS_PERSONAL_ACCOUNT", "INS_BAD_SOURCE",
      "INS_ENGAGEMENT_ABOVE_REACH", "INS_UNIQUE_ABOVE_VISITS",
      "INS_MISSING_COLUMN", "INS_UNKNOWN_COLUMN", "INS_BAD_NUMBER",
      "INS_BAD_PLATFORM", "INS_UNSAFE_TEXT", "INS_TEXT_TOO_LONG",
      "INS_TOO_MANY_ROWS"]) {
      expect([code, `e.${code}` in WORDS]).toEqual([code, true]);
    }
    for (const code of ["INS_OWNER_MISSING", "INS_OWNER_LONG",
      "INS_PERSONAL_ACCOUNT", "INS_NO_ROWS", "INS_TOO_MANY_ROWS",
      "INS_NOTHING_TO_CLEAR", "INS_NO_DATA"]) {
      expect([code, `why.${code}` in WORDS]).toEqual([code, true]);
    }
    expect(LAYOUTS.website.required.length).toBeGreaterThan(3);
  });

  it("gives its areas both languages and keeps IT out", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["insights.website",
      "insights.social", "insights.import"]);
    for (const a of AREAS) {
      expect([a.id, a.label.en !== "" && a.label.ar !== ""])
        .toEqual([a.id, true]);
      expect([a.id, a.noIt, a.roles]).toEqual(
        [a.id, true, ["hr", "gm", "manager"]]);
    }
  });
});
