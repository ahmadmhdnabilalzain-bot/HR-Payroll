import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import {
  buildDemoCompany,
  CLASS_A_MAX,
  costClassOf,
  IT_MODELS,
  IT_STOCK,
  IT_TEMPLATES,
  IT_TYPES,
  itTeam,
  resolveChain,
  seedAssets,
  suggestItem,
  WHO_SIGNS,
} from "../src";

const c = buildDemoCompany();

describe("IT requests data", () => {
  it("cost classes are bands with fixed limits", () => {
    expect(costClassOf(CLASS_A_MAX)).toBe("A");
    expect(costClassOf(fils(CLASS_A_MAX + 1n))).toBe("B");
    expect(costClassOf(fils(500000n))).toBe("C");
  });

  it("every model has stock above its reorder level at the start", () => {
    expect(IT_STOCK.map((x) => x.itemId).sort())
      .toEqual(IT_MODELS.map((x) => x.id).sort());
    for (const x of IT_STOCK) expect(x.inStock).toBeGreaterThan(
      x.reorderLevel);
  });

  it("each type has a template, a who-signs row and ends with IT", () => {
    for (const t of IT_TYPES) {
      const row = WHO_SIGNS.find((r) => r.type === t)!;
      expect(row.group).toBe("it");
      expect(["it", "it-officer"]).toContain(row.steps.at(-1)!.role);
      expect(IT_TEMPLATES.some((x) => x.signing === t)).toBe(true);
    }
  });

  it("the line manager signs only above class A, in words", () => {
    const e = c.employees.find((x) => x.jobKey === "payments-officer")!;
    const none = resolveChain(c, "it-equipment", e.id);
    expect(none.steps[0]!.condition).toBe("only above class A");
    const cheap = resolveChain(c, "it-equipment", e.id,
      { amount: fils(45000n) });
    expect(cheap.steps.map((s) => s.role)).toEqual(["it"]);
  });

  it("seeds a laptop for every active person, tags unique", () => {
    const assets = seedAssets(c);
    expect(new Set(assets.map((a) => a.tag)).size).toBe(assets.length);
    expect(assets.filter((a) => a.modelId.startsWith("lap")).length)
      .toBeGreaterThan(20);
    expect(itTeam(c).length).toBe(4);
  });

  it("suggests the first thing missing from the kit", () => {
    expect(suggestItem(3, []).kind).toBe("laptop");
    expect(suggestItem(3, ["laptop", "monitor"]).kind).toBe("docking");
  });
});
