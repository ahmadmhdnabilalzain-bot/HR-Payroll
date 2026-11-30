import { describe, expect, it } from "vitest";
import { buildRegistry, registry } from "../../src/kernel/registry";

/**
 * Deleting the marketing folder leaves the rest standing: take the
 * module out of the registry (as deleting it does) and see that nothing
 * else notices.
 */
const all = registry().modules;
const without = all.filter((m) => m.id !== "marketing");
const kept = buildRegistry(without);

describe("the registry without the marketing module", () => {
  it("has the module to take out, and the rest after it", () => {
    expect(all.map((m) => m.id)).toContain("marketing");
    expect(without).toHaveLength(all.length - 1);
  });

  it("passes check() and no module requires marketing", () => {
    expect(() => kept.check()).not.toThrow();
    for (const m of without) {
      expect(m.requires ?? [], m.id).not.toContain("marketing");
    }
  });

  it("has no area, section, slice, reducer or audit of marketing", () => {
    const ids = kept.areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("marketing."))).toEqual([]);
    expect(kept.areas().filter((a) => a.group === "marketing")).toEqual([]);
    expect(kept.sections()).not.toContain("marketing");
    expect(Object.keys(kept.slices().initial)).not.toContain("marketing");
    expect([...kept.slices().reducers.keys()]
      .filter((t) => t.startsWith("mkt-"))).toEqual([]);
    expect([...kept.audit().keys()].filter((t) => t.startsWith("mkt-")))
      .toEqual([]);
  });

  it("the only effect on its actions is the CRM adapter's", () => {
    // wiring/marketing-crm.adapter.ts is named for the module and is
    // deleted with it (like CRM's own wiring files): the one registration
    // to remove. No other module hooks a marketing action.
    for (const t of ["mkt-form-submit", "mkt-register"]) {
      expect(kept.effectsFor(t).map((e) => e.id))
        .toEqual(["marketing-crm-leads"]);
    }
    const others = kept.effectsFor("mkt-link-click");
    expect(others).toEqual([]);
  });

  it("the full registry did have all of them (the test can fail)", () => {
    const ids = registry().areas().map((a) => a.id);
    expect(ids.filter((i) => i.startsWith("marketing."))).toHaveLength(10);
    expect(registry().sections()).toContain("marketing");
    expect(Object.keys(registry().slices().initial)).toContain("marketing");
    expect(registry().ownerOf("area", "marketing.campaigns"))
      .toBe("marketing");
    expect([...registry().slices().reducers.keys()]
      .filter((t) => t.startsWith("mkt-")).length).toBeGreaterThan(20);
  });

  it("no other module's areas, notes, tasks or tiles name marketing", () => {
    const named = (id: string): boolean => /^marketing([.\-]|$)/.test(id);
    for (const m of without) {
      const own = [
        ...(m.areas?.() ?? []).flatMap((g) => g.areas.map((a) => a.id)),
        ...(m.notes?.() ?? []).map((n) => n.id),
        ...(m.tailNotes?.() ?? []).map((n) => n.id),
        ...(m.tasks?.() ?? []).map((t) => t.id),
        ...(m.tiles?.() ?? []).map((t) => t.id),
      ];
      expect(own.filter(named), m.id).toEqual([]);
    }
    expect(kept.notes().filter((n) => named(n.id))).toEqual([]);
    expect(kept.tasks().filter((t) => named(t.id))).toEqual([]);
  });

  it("marketing adds no note, task or tile to Home", () => {
    expect(kept.notes().length).toBe(registry().notes().length);
    expect(kept.tasks().length).toBe(registry().tasks().length);
  });
});
