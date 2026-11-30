import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMMERCIAL_IDS } from "./helpers/optional-ids";
import { discoverModules } from "../../src/kernel/registry";

/**
 * docs/specs/module-inventory-map.md must name every registered module and
 * every commercial id in backticks, so the map cannot rot when a module
 * is added.
 */
const DOC = readFileSync(join(__dirname, "../../../../docs/specs/" +
  "module-inventory-map.md"), "utf8");

describe("module wiring map", () => {
  it("names every registered module id", () => {
    const missing = discoverModules().map((m) => m.id)
      .filter((id) => !DOC.includes(`\`${id}\``));
    expect(missing).toEqual([]);
  });

  it("names every commercial id", () => {
    const missing = COMMERCIAL_IDS.filter((id) =>
      !DOC.includes(`\`${id}\``));
    expect(missing).toEqual([]);
  });

  it("keeps lines within 80 characters", () => {
    expect(DOC.split("\n").filter((l) => l.length > 80)).toEqual([]);
  });
});
