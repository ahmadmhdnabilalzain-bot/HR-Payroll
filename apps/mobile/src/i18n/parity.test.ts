import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { ar } from "./ar";
import { en } from "./en";
import { createT } from "./t";
import type { Msg } from "./types";

const EN: Record<string, Msg> = en;
const AR: Record<string, Msg> = ar;
const BRAND = new Set(["app.name", "settings.english"]);
const ARABIC_LETTER = /[ء-ي]/;
const FORMS = ["zero", "one", "two", "few", "many", "other"];

const texts = (m: Msg): string[] =>
  typeof m === "string" ? [m] : Object.values(m);
const holes = (s: string): string[] =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "");
const holesOf = (m: Msg): string[] =>
  [...new Set(texts(m).flatMap(holes))].sort();

describe("catalogue parity", () => {
  it("has the same keys", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it("has no empty strings", () => {
    for (const cat of [EN, AR]) {
      for (const [k, m] of Object.entries(cat)) {
        for (const s of texts(m)) {
          expect(s.trim(), k).not.toBe("");
        }
      }
    }
  });

  it("keeps the same placeholders in both languages", () => {
    for (const k of Object.keys(EN)) {
      expect(holesOf(AR[k] as Msg), k).toEqual(holesOf(EN[k] as Msg));
    }
  });

  it("writes Arabic values in Arabic", () => {
    for (const [k, m] of Object.entries(AR)) {
      if (BRAND.has(k)) continue;
      for (const s of texts(m)) {
        const bare = s.replace(/\{\w+\}/g, "");
        expect(ARABIC_LETTER.test(bare), `${k}: ${s}`).toBe(true);
      }
    }
  });

  it("uses Western digits only", () => {
    for (const m of Object.values(AR)) {
      for (const s of texts(m)) expect(s).not.toMatch(/[٠-٩]/);
    }
  });

  it("gives plurals the right forms", () => {
    for (const [k, m] of Object.entries(EN)) {
      const a = AR[k] as Msg;
      expect(typeof a, k).toBe(typeof m);
      if (typeof m === "string" || typeof a === "string") continue;
      expect(Object.keys(m).sort(), k).toEqual(["one", "other"]);
      expect(Object.keys(a).sort(), k).toEqual([...FORMS].sort());
    }
  });
});

describe("createT", () => {
  it("interpolates and picks plural forms", () => {
    const en = createT("en");
    expect(en("home.greeting", { name: "Sara" })).toBe("Hello, Sara");
    expect(en("common.days", { count: 1 })).toBe("1 day");
    expect(en("common.days", { count: 3 })).toBe("3 days");
    const ar = createT("ar");
    expect(ar("common.days", { count: 2 })).toBe("يومان");
    expect(ar("common.days", { count: 5 })).toBe("5 أيام");
    expect(ar("common.days", { count: 11 })).toBe("11 يومًا");
  });

  it("fails loudly on a plural without a count", () => {
    expect(() => createT("en")("common.days")).toThrow(RangeError);
  });
});

describe("view-model keys", () => {
  it("all exist in en", async () => {
    const dir = join(__dirname, "..", "core", "viewmodels");
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".ts") || f.endsWith(".test.ts")) continue;
      const mod = (await import(pathToFileURL(join(dir, f)).href)) as
        Record<string, unknown>;
      const keys = mod["VIEWMODEL_KEYS"];
      if (!Array.isArray(keys)) continue;
      for (const key of keys) {
        expect(Object.hasOwn(EN, String(key)), String(key)).toBe(true);
      }
    }
  });
});
