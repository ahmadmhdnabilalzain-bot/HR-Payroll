import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../../src/i18n";
import { GROUPS, MODULES, modulesIn } from "../../src/lib/modules";
import data from "../../src/data/screens.json";

const repo = join(import.meta.dirname, "..", "..", "..");

describe("modules", () => {
  it("every module has complete copy in both languages", () => {
    for (const d of Object.values(dictionaries)) {
      expect(Object.keys(d.modules.items).sort()).toEqual(
        MODULES.map((m) => m.id).sort(),
      );
      for (const item of Object.values(d.modules.items)) {
        for (const text of Object.values(item)) expect(text).not.toBe("");
      }
    }
  });

  it("every tile descriptor is at most seven words", () => {
    for (const d of Object.values(dictionaries)) {
      for (const item of Object.values(d.modules.items)) {
        expect(item.tag.split(/\s+/).length, item.tag).toBeLessThanOrEqual(7);
      }
    }
  });

  it("every module sits in a known group and no id repeats", () => {
    const ids = MODULES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(GROUPS.flatMap((g) => modulesIn(g))).toHaveLength(MODULES.length);
  });

  // The evidence lives in the product repository around site/. When the
  // site is checked out alone there is nothing to check against.
  it.skipIf(!existsSync(join(repo, "packages")))(
    "every evidence path exists in the repository",
    () => {
      for (const m of MODULES) {
        expect(m.evidence.length).toBeGreaterThan(0);
        for (const path of m.evidence) {
          expect(existsSync(join(repo, path)), `${m.id}: ${path}`).toBe(true);
        }
      }
    },
  );

  // A real screen is shown only for a module the inventory marks as
  // built (in whole or in the part the screen shows), never for one that
  // runs in the demo only or is partly built.
  it("only built modules have a screen, and every image file exists", () => {
    const site = join(repo, "site");
    for (const [id, s] of Object.entries(data.screens)) {
      if (id !== "home") {
        const m = MODULES.find((x) => x.id === id);
        expect(m, id).toBeDefined();
        expect(m?.state, id).toMatch(/^(Built|\w+ built)/);
      }
      expect(s.route).toMatch(/^#\//);
      for (const lang of ["en", "ar"] as const) {
        expect(s.title[lang], `${id} ${lang}`).not.toBe("");
        for (const file of [
          ...data.widths.map((w) => `${id}-${lang}-${w}.avif`),
          `${id}-${lang}-${data.widths[0]}.webp`,
        ]) {
          expect(existsSync(join(site, "public", "product", file)), file).toBe(true);
        }
      }
    }
  });
});
