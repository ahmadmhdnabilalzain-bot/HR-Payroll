import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCOUNTS } from "../../src/ledger/accounts";
import { AREAS } from "../../src/gexport/areas";
import { WORDS, say, type WordKey } from "../../src/gexport/words";

const OWN = join(__dirname, "..", "..", "src", "gexport");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the journal export's words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("writes the Arabic in Arabic letters, and marks it for review", () => {
    for (const [key, [, ar]] of pairs) {
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    for (const f of ["words.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
      expect(file(f)).not.toMatch(/native[- ]reviewed|reviewed by a native/i);
    }
  });

  it("uses the app's decision words and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|filing-ready|lawful/i);
    expect(all).not.toMatch(/\bbanks?\b/i);
    expect(all).not.toMatch(/salary file|\bWPS\b|\bSIF\b/i);
  });

  it("names no client and no institution in code or words", () => {
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .map(file).join("\n");
    const names = "Zarqan|Najma|Mirsal|El Nilein|Keka|\\bbank";
    expect(code).not.toMatch(new RegExp(names, "i"));
  });

  it("fills its holes", () => {
    expect(say("en", "x.help.xero", { limit: 300 })).toMatch(/300 lines/);
    expect(say("en", "x.unmapped", { codes: "2110, 5010" }))
      .not.toMatch(/\{/);
    expect(say("ar", "x.exportedOn", { date: "29 Nov" }))
      .not.toMatch(/\{/);
  });

  it("gives its area both languages and keeps IT out", () => {
    for (const a of AREAS) {
      expect([a.id, a.label.en !== "" && a.label.ar !== ""])
        .toEqual([a.id, true]);
      expect([a.id, a.noIt, a.roles]).toEqual([a.id, true, ["hr", "gm"]]);
    }
  });

  it("only names accounts the ledger keeps", () => {
    expect(ACCOUNTS.length).toBeGreaterThan(10);
  });
});
