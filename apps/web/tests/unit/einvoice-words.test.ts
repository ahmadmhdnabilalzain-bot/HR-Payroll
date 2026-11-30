import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/einvoice/areas";
import { CHECK_IDS } from "../../src/einvoice/model";
import { DATE_KEYS } from "../../src/einvoice/readiness";
import { HONEST, WORDS, say, type WordKey }
  from "../../src/einvoice/words";

const OWN = join(__dirname, "..", "..", "src", "einvoice");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the e-invoicing words", () => {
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
    for (const f of ["words.ts", "words-fix.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
    }
  });

  it("has a word for every check, date rule and finding code", () => {
    for (const c of CHECK_IDS) {
      expect(WORDS).toHaveProperty(`c.${c}`);
      expect(WORDS).toHaveProperty(`c.${c}.d`);
    }
    for (const k of DATE_KEYS) expect(WORDS).toHaveProperty(`d.${k}`);
    const codes = [...file("checks.ts").matchAll(/"([A-Z][A-Z_]{3,})"/g)]
      .map((m) => m[1] ?? "").filter((c) => c !== "UNCODED");
    const wanted = new Set(codes.filter((c) => /^[A-Z_]+$/.test(c)));
    for (const c of ["SELLER_TRN_MISSING", "BUYER_TRN_MISSING",
      "SELLER_TRN_SHAPE", "BUYER_TRN_SHAPE"]) wanted.add(c);
    for (const c of wanted) {
      if (c === "TRN" || c === "SELLER" || c === "BUYER") continue;
      if (/^(SR|ZR|EX|OOS|UND)$/.test(c)) continue;
      expect([c, `fix.${c}` in WORDS]).toEqual([c, true]);
    }
  });

  it("uses the app's decision words and claims nothing", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/keka|compliant|certified|lawful|valid(ated)?\b/i);
    expect(all).not.toMatch(/ready for (filing|submission)|\bprice/i);
    // "accepted" appears only in the one plain statement.
    const withAccepted = pairs.filter(([, [en]]) => /accept/i.test(en))
      .map(([k]) => k);
    expect(withAccepted).toEqual(["honest"]);
    expect(HONEST[0]).toMatch(/generic structured export/);
    expect(HONEST[0]).toMatch(/No accredited service provider is appointed/);
    expect(HONEST[0]).toMatch(/sent to or accepted by any authority/);
  });

  it("names no client and no institution in code or words", () => {
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .map(file).join("\n");
    expect(code).not.toMatch(/Najma|Mirsal|El Nilein|Keka|\bbank/i);
    expect(code).not.toMatch(/Date\.now\(|new Date\(/);
  });

  it("fills its holes", () => {
    expect(say("en", "fix.NUMBER_GAP", { n: 2, other: "SI-3" }))
      .not.toMatch(/\{/);
    expect(say("ar", "k.open", { number: "SI-3" })).not.toMatch(/\{/);
  });

  it("gives its areas both languages and keeps IT out", () => {
    expect(AREAS).toHaveLength(3);
    for (const a of AREAS) {
      expect([a.id, a.label.en !== "" && a.label.ar !== ""])
        .toEqual([a.id, true]);
      expect([a.id, a.noIt, a.roles, a.section, a.group])
        .toEqual([a.id, true, ["hr", "gm"], "reports", "finance"]);
    }
  });
});
