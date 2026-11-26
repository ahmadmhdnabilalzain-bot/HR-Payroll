import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Ruling 1: no copy, constant or comment in the meeting code claims
 * the feature is lawful, permitted or compliant. The launch gate only
 * records that a clearance reference exists.
 */
const ROOT = join(import.meta.dirname, "..", "..");
const CLAIM = new RegExp("\\b(lawful|permitted|compliant|licen[cs]ed " +
  "to|legal to|is legal|are legal|allowed by law|approved by tdra)\\b",
  "i");

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return listTs(p);
    return e.name.endsWith(".ts") ? [p] : [];
  });
}

const FILES = [
  ...listTs(join(ROOT, "api", "src", "meetings")),
  ...readdirSync(join(ROOT, "contract", "src"))
    .filter((f) => f.startsWith("meeting") || f.includes("-meetings"))
    .map((f) => join(ROOT, "contract", "src", f)),
];

describe("meeting copy makes no legal claim", () => {
  it("the pattern catches planted claims", () => {
    expect(CLAIM.test("Meetings are lawful here.")).toBe(true);
    expect(CLAIM.test("This is permitted by TDRA.")).toBe(true);
    expect(CLAIM.test("A reference is recorded.")).toBe(false);
  });
  it("scans the meeting sources", () => {
    expect(FILES.length).toBeGreaterThan(5);
    for (const f of FILES) {
      const hits = readFileSync(f, "utf8").split("\n")
        .filter((l) => CLAIM.test(l));
      expect(hits, f).toEqual([]);
    }
  });
});
