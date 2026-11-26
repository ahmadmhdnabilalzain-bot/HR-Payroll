import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(import.meta.dirname, "..", "src");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p)
      : p.endsWith(".ts") ? [p] : [];
  });
}

/** Ruling 11: no pay code reads bonus proposals. */
describe("bonus isolation", () => {
  it("nothing under src/payroll imports talent or names the table", () => {
    for (const f of files(join(SRC, "payroll"))) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/from "\.\.\/talent/);
      expect(text, f).not.toContain("bonus_proposals");
    }
  });
  it("the table name appears only under src/talent", () => {
    const hits = files(SRC).filter((f) =>
      readFileSync(f, "utf8").includes("bonus_proposals"))
      .map((f) => relative(SRC, f));
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) expect(h, h).toMatch(/^talent\//);
  });
});
