import { describe, expect, it } from "vitest";
import { defineModule } from "../../src/kernel/define";
import { buildRegistry } from "../../src/kernel/registry";

/**
 * Step 7, the gate itself, on fake modules: the registry stays whole and
 * the same for every tenant, and each provider list answers for the
 * modules it is asked about (spec 2.7). The real modules are checked
 * for every tenant in tenants-three.test.ts (T9).
 */
const note = (id: string) => ({ id, place: "main" as const,
  provide: () => [] });
const task = (id: string) => ({ id, provide: () => [] });
const tile = (id: string) => ({ id, boards: ["hr" as const],
  provide: () => { throw new Error("not called"); } });

const fake = () => buildRegistry([
  defineModule({ id: "plain", notes: () => [note("n-plain")] }),
  defineModule({ id: "extra", sections: ["extra"], itemKinds: ["xk"],
    resolvers: () => ({ xk: () => null }),
    areas: () => [{ group: "extra", areas: [{ id: "extra.list",
      label: { en: "Extra", ar: "Extra" }, section: "pay", group: "month",
      status: "live", archetype: "LF",
      route: { section: "pay-run", rest: ["extra"] } }] }],
    notes: () => [note("n-extra")], tasks: () => [task("t-extra")],
    tailNotes: () => [{ id: "tail-extra", provide: () => [] }],
    tiles: () => [tile("tile-extra")] }),
]);

describe("module providers answer for the modules that are on", () => {
  const off = (id: string): boolean => id !== "extra";

  it("lists everything when no filter is given", () => {
    const r = fake();
    expect(r.notes().map((n) => n.id)).toEqual(["n-extra", "n-plain"]);
    expect(r.tasks()).toHaveLength(1);
    expect(r.tiles()).toHaveLength(1);
  });

  it("leaves out the notes, tasks, tail notes and tiles of a module off",
    () => {
      const r = fake();
      expect(r.notes(off).map((n) => n.id)).toEqual(["n-plain"]);
      expect(r.tasks(off)).toEqual([]);
      expect(r.tailNotes(off)).toEqual([]);
      expect(r.tiles(off)).toEqual([]);
    });

  it("a filter never changes what the registry holds", () => {
    const r = fake();
    r.notes(off);
    expect(r.areas().map((a) => a.id)).toEqual(["extra.list"]);
    expect(r.sections()).toEqual(["extra"]);
    expect(r.itemKinds()).toEqual(["xk"]);
  });

  it("names the module that owns an area, section or item kind", () => {
    const r = fake();
    expect(r.ownerOf("area", "extra.list")).toBe("extra");
    expect(r.ownerOf("section", "extra")).toBe("extra");
    expect(r.ownerOf("itemKind", "xk")).toBe("extra");
    expect(r.ownerOf("area", "nobody")).toBeNull();
  });
});
