import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/talentx/payprop/areas";
import { W } from "../../src/talentx/payprop/words";
import { allModules } from "./talentx-payprop-mods";

const holes = (s: string): string[] =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

describe("pay proposals: words", () => {
  it("has Arabic for every string, with the same placeholders", () => {
    for (const [k, v] of Object.entries(W)) {
      expect(v.en, k).not.toBe("");
      expect(v.ar, k).toMatch(/[؀-ۿ]/);
      expect(holes(v.ar), k).toEqual(holes(v.en));
    }
  });

  it("never says approved", () => {
    for (const v of Object.values(W)) expect(v.en).not.toMatch(/approv/i);
  });

  it("names the nav areas in both languages, for HR and GM only", () => {
    for (const a of AREAS) {
      expect(a.id.startsWith("payprop.")).toBe(true);
      expect(a.label.ar).toMatch(/[؀-ۿ]/);
      expect(a.roles).toEqual(["hr", "gm"]);
      expect(a.noIt).toBe(true);
    }
    expect(new Set(AREAS.map((a) => a.id)).size).toBe(AREAS.length);
  });

  it("registers as a module with its own section", async () => {
    const m = await allModules();
    expect(m.id).toBe("talentx-payprop");
    expect(m.sections).toEqual(["talent-payprop"]);
  });
});
