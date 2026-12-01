import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WORDS } from "../../src/preboarding/words";

const DIR = join(process.cwd(), "src/preboarding");
const placeholders = (s: string): string =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("pre-boarding wording", () => {
  it("every string has an English and an Arabic line", () => {
    for (const [k, v] of Object.entries(WORDS)) {
      expect(v.en.trim(), k).not.toBe("");
      expect(v.ar.trim(), k).not.toBe("");
    }
  });

  it("each Arabic line has the same placeholders as its English line", () => {
    for (const [k, v] of Object.entries(WORDS)) {
      expect(placeholders(v.ar), k).toBe(placeholders(v.en));
    }
  });

  it("never says approved or approval to the user", () => {
    for (const [k, v] of Object.entries(WORDS)) {
      expect(`${v.en} ${v.ar}`, k).not.toMatch(/approv/i);
    }
  });
});

describe("pre-boarding clock", () => {
  it("reads no clock: no Date.now() and no new Date()", () => {
    for (const f of readdirSync(DIR)) {
      if (!/\.tsx?$/.test(f)) continue;
      const text = readFileSync(join(DIR, f), "utf8");
      expect(text, f).not.toMatch(/Date\.now\(|new Date\(/);
    }
  });
});
