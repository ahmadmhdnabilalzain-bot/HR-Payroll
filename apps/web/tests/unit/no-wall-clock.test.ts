import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The time-windowed views ("this week", "next 30 days", "due soon") read
 * the demo's own today (AS_OF, 27 Oct 2026), never the machine's clock,
 * so the same rows show on any day (LEDGER 24v). This keeps it so: no
 * screen reads `Date.now()` or `new Date()` with no argument. (A clock
 * for motion, `performance.now()`, is not a date and is allowed.) The one
 * exception is the entry point, `main.tsx`, which hands the real clock to
 * the idle reminder; that only times a countdown and shows no date.
 */
const SRC = join(import.meta.dirname, "..", "..", "src");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe("no screen reads the machine's date", () => {
  it("finds no Date.now() or new Date() in src", () => {
    const hits = files(SRC).filter((f) => !f.endsWith("/src/main.tsx"))
      .flatMap((f) => readFileSync(f, "utf8")
      .split("\n").flatMap((line, i) =>
        /Date\.now\(\)|new Date\(\s*\)/.test(line)
          ? [`${f.slice(SRC.length + 1)}:${String(i + 1)}`] : []));
    expect(hits).toEqual([]);
  });
});
