import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/connectors/areas";
import { CONNECTORS } from "../../src/connectors/model";
import { WORDS, say, type WordKey } from "../../src/connectors/words";

const OWN = join(__dirname, "..", "..", "src", "connectors");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the connectors' words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("writes the Arabic in Arabic letters and marks it for review", () => {
    for (const [key, [, ar]] of pairs) {
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    for (const f of ["words.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
    }
  });

  it("says, in both languages, what the layouts are and are not", () => {
    const [en, ar] = WORDS["c.notice"];
    expect(en.toLowerCase()).toContain("demo adapter: the file layout " +
      "is a generic stand-in, not any vendor's own format");
    expect(ar).toMatch(/محوّل تجريبي/);
    expect(WORDS["c.demoTag"]).toEqual(["Demo adapter", "محوّل تجريبي"]);
  });

  it("makes no claim of certification, partnership or integration", () => {
    const rest = pairs.filter(([k]) => k !== "c.notice")
      .map(([, [en]]) => en).join("\n");
    expect(rest).not.toMatch(/certif|endors|partner|official|integrat/i);
    expect(rest).not.toMatch(/\bapprov/i);
    expect(rest).not.toMatch(/keka|compliant|lawful|filing-ready/i);
  });

  it("uses a vendor's name only as a plain label from the registry", () => {
    const text = pairs.map(([, [en]]) => en).join("\n");
    for (const c of CONNECTORS) expect(text).not.toContain(c.name);
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .filter((f) => !["model.ts", "areas.ts", "audit.ts", "module.ts",
        "run.ts"].includes(f)).map(file).join("\n");
    for (const c of CONNECTORS) expect(code).not.toContain(`"${c.name}"`);
    expect(code).not.toMatch(/Keka|Zarqan|Najma|Mirsal|El Nilein/);
  });

  it("fills its holes", () => {
    expect(say("en", "f.CONN_UNBALANCED", { id: "MJ-0001" }))
      .not.toMatch(/\{/);
    expect(say("ar", "d.done", { file: "a.csv", records: 3 }))
      .not.toMatch(/\{/);
  });

  it("gives its area both languages and keeps IT out", () => {
    for (const a of AREAS) {
      expect([a.id, a.label.en !== "" && a.label.ar !== ""])
        .toEqual([a.id, true]);
      expect([a.id, a.noIt, a.roles]).toEqual([a.id, true, ["hr", "gm"]]);
    }
  });

  it("has a word for every problem the engine can name", () => {
    for (const c of ["empty-file", "wrong-header", "wrong-columns",
      "wrong-constant", "empty-name", "empty-code", "bad-email",
      "bad-phone", "bad-currency", "bad-terms", "duplicate-code",
      "duplicate-name", "unsafe-text", "too-long"]) {
      expect(`p.${c}` in WORDS).toBe(true);
    }
    for (const c of ["CONN_EMPTY", "CONN_UNBALANCED", "CONN_BAD_AMOUNT",
      "CONN_UNMAPPED", "CONN_NOT_TIED"]) {
      expect(`f.${c}` in WORDS).toBe(true);
    }
  });
});
