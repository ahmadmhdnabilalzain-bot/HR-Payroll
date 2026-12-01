import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/demo-connectors/areas";
import { CONNECTORS } from "../../src/demo-connectors/registry";
import { WORDS, say, type WordKey } from "../../src/demo-connectors/words";

const OWN = join(__dirname, "..", "..", "src", "demo-connectors");
const files = readdirSync(OWN).filter((f) => /\.(ts|tsx|css)$/.test(f));
const text = (f: string): string => readFileSync(join(OWN, f), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the Demo connectors' words", () => {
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
      expect(text(f)).toMatch(/NEEDS NATIVE REVIEW: the Arabic labels are/);
    }
  });

  it("holds the two labels exactly, and every connector says Demo", () => {
    expect(WORDS["label.sales"][0]).toBe("Sales system (Demo connector)");
    expect(WORDS["label.tracker"][0])
      .toBe("Issue tracker (Demo connector)");
    expect(say("en", "tag")).toBe("Demo connector");
    for (const c of CONNECTORS) {
      expect(WORDS[`label.${c.id}` as WordKey][0]).toBe(c.label);
    }
  });

  it("has a word for every mapping row and every problem", () => {
    for (const c of CONNECTORS) {
      for (const r of c.mapping) {
        for (const side of ["from", "to"] as const) {
          const k = `f.${c.id}.${r.id}.${side}`;
          expect(k in WORDS ? WORDS[k as WordKey][0] : null).toBe(r[side]);
        }
      }
    }
  });
});

describe("the Demo connectors' rules", () => {
  it("keeps lines to 80 characters", () => {
    for (const f of files) {
      for (const line of text(f).split("\n")) {
        expect([f, line.length <= 80]).toEqual([f, true]);
      }
    }
  });

  it("names no vendor and never says approved", () => {
    const names = [["sales", "force"], ["ji", "ra"], ["ke", "ka"],
      ["hub", "spot"], ["zo", "ho"], ["x", "ero"], ["quick", "books"]]
      .map((x) => x.join(""));
    const banned = new RegExp(`${names.join("|")}|\\bsap\\b|\\bappro` +
      "ved?\\b", "i");
    for (const f of files) {
      expect([f, banned.test(text(f))]).toEqual([f, false]);
    }
  });

  it("makes no network call and reads no clock", () => {
    for (const f of files) {
      const t = text(f);
      expect([f, /fetch\(\s*["'`]|XMLHttpRequest|WebSocket/.test(t)])
        .toEqual([f, false]);
      expect([f, /Date\.now\(|new Date\(/.test(t)]).toEqual([f, false]);
    }
  });

  it("keeps the area for HR and the General manager, without IT", () => {
    expect(AREAS).toHaveLength(1);
    expect(AREAS[0]?.roles).toEqual(["hr", "gm"]);
    expect(AREAS[0]?.noIt).toBe(true);
    expect(AREAS[0]?.route).toEqual({ section: "demo-connectors" });
  });

  it("has no sector gate: the Setup switch decides", () => {
    expect(text("module.ts")).not.toMatch(/sectors: \[\]/);
    expect(text("module.ts")).toMatch(/feature-switch/);
  });

  it("types sizes only from the tokens and hovers only on hover devices",
    () => {
      const css = text("demo-connectors.module.css");
      expect(css).not.toMatch(/font-size:\s*\d/);
      expect(css).not.toMatch(/:hover/);
    });
});
