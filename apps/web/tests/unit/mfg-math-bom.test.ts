import { describe, expect, it } from "vitest";
import {
  explode, leafTotals, lowLevelCodes, pickBom, rollUp, whereUsed,
  type BomDef, type BomLine,
} from "../../src/manufacturing/math/bom";

const L = (partId: string, qty: number, scrapBp = 0, altGroup = ""):
  BomLine => ({ id: `l-${partId}`, partId, qty, scrapBp, altGroup });
const B = (partId: string, version: number, lines: BomLine[],
  status: BomDef["status"] = "active"): BomDef =>
  ({ id: `${partId}-v${version}`, partId, version, status, lines });

// Table: 1 top, 4 legs (5% scrap), 1 frame. Frame: 2 rails, 8 screws.
const BOMS = [
  B("table", 1, [L("top", 1), L("leg", 4, 500), L("frame", 1)]),
  B("frame", 1, [L("rail", 2), L("screw", 8)]),
];

describe("pickBom", () => {
  it("takes the highest active version", () => {
    const b = [B("a", 1, []), B("a", 2, []), B("a", 3, [], "draft"),
      B("a", 4, [], "retired")];
    expect(pickBom(b, "a")?.version).toBe(2);
  });
  it("can stop at a version and returns null when none", () => {
    const b = [B("a", 1, []), B("a", 2, [])];
    expect(pickBom(b, "a", 1)?.version).toBe(1);
    expect(pickBom(b, "z")).toBeNull();
  });
});

describe("explode", () => {
  it("goes through every level and rounds scrap up", () => {
    const rows = explode(BOMS, "table", 10);
    const q = (p: string) => rows.find((r) => r.partId === p)!;
    expect(q("leg").qty).toBe(42);
    expect(q("frame").qty).toBe(10);
    expect(q("rail")).toMatchObject({ qty: 20, level: 2,
      parentId: "frame" });
    expect(q("screw").qty).toBe(80);
  });
  it("totals only the bought parts", () => {
    const t = leafTotals(explode(BOMS, "table", 10));
    expect(t.get("frame")).toBeUndefined();
    expect(t.get("rail")).toBe(20);
    expect(t.get("top")).toBe(10);
  });
  it("sums a part used on two levels", () => {
    const b = [B("a", 1, [L("x", 1), L("m", 1)]), B("m", 1, [L("x", 3)])];
    expect(leafTotals(explode(b, "a", 2)).get("x")).toBe(8);
  });
  it("uses the primary alternative, or the chosen one", () => {
    const b = [B("a", 1, [L("steel", 2, 0, "g"), L("alu", 3, 0, "g"),
      L("bolt", 1)])];
    expect(explode(b, "a", 1).map((r) => r.partId))
      .toEqual(["steel", "bolt"]);
    expect(explode(b, "a", 1, { choose: { g: "alu" } })
      .map((r) => [r.partId, r.qty])).toEqual([["alu", 3], ["bolt", 1]]);
  });
  it("ignores a choice that is not in the group", () => {
    const b = [B("a", 1, [L("s", 1, 0, "g"), L("t", 1, 0, "g")])];
    expect(explode(b, "a", 1, { choose: { g: "zz" } })[0]!.partId)
      .toBe("s");
  });
  it("explodes nothing for a part with no BOM", () => {
    expect(explode(BOMS, "rail", 5)).toEqual([]);
  });
  it("ignores draft and retired versions", () => {
    const b = [B("a", 1, [L("x", 1)]), B("a", 2, [L("y", 1)], "draft")];
    expect(explode(b, "a", 1)[0]!.partId).toBe("x");
  });
  it("detects a cycle and names the path", () => {
    const b = [B("a", 1, [L("b", 1)]), B("b", 1, [L("a", 1)])];
    expect(() => explode(b, "a", 1)).toThrowError(/a > b > a/);
    try { explode(b, "a", 1); } catch (e) {
      expect((e as { code: string }).code).toBe("BOM_CYCLE");
    }
  });
  it("stops at the depth limit", () => {
    const b = [B("a", 1, [L("b", 1)]), B("b", 1, [L("c", 1)]),
      B("c", 1, [L("d", 1)])];
    expect(() => explode(b, "a", 1, { maxDepth: 2 })).toThrow();
    expect(explode(b, "a", 1, { maxDepth: 3 })).toHaveLength(3);
  });
  it("refuses a fractional quantity", () => {
    expect(() => explode(BOMS, "table", 1.5)).toThrow();
  });
});

describe("lowLevelCodes", () => {
  it("is 0 for finished and deeper for components", () => {
    const m = lowLevelCodes(BOMS, ["table", "frame", "rail", "top"]);
    expect([m.get("table"), m.get("frame"), m.get("rail"), m.get("top")])
      .toEqual([0, 1, 2, 1]);
  });
  it("takes the deepest path", () => {
    const b = [B("a", 1, [L("x", 1), L("m", 1)]), B("m", 1, [L("x", 1)])];
    expect(lowLevelCodes(b, ["x"]).get("x")).toBe(2);
  });
  it("throws on a cycle", () => {
    const b = [B("a", 1, [L("b", 1)]), B("b", 1, [L("a", 1)])];
    expect(() => lowLevelCodes(b, ["a"])).toThrow();
  });
});

describe("whereUsed", () => {
  it("lists the active parents", () => {
    expect(whereUsed(BOMS, "rail")).toEqual([{ bomId: "frame-v1",
      parentId: "frame" }]);
    expect(whereUsed(BOMS, "table")).toEqual([]);
  });
});

describe("rollUp", () => {
  const cost: Record<string, number> = { top: 5000, leg: 1000, rail: 300,
    screw: 10 };
  it("rolls made parts from bought ones, scrap in", () => {
    // frame: 2*300 + 8*10 = 680; table: 5000 + 4*1.05*1000 + 680
    expect(rollUp(BOMS, "table", (p) => cost[p] ?? null).material)
      .toBe(5000 + 4200 + 680);
  });
  it("uses the chosen alternative", () => {
    const b = [B("a", 1, [L("s", 1, 0, "g"), L("t", 1, 0, "g")])];
    const c = (p: string) => p === "s" ? 100 : 40;
    expect(rollUp(b, "a", c).material).toBe(100);
    expect(rollUp(b, "a", c, { choose: { g: "t" } }).material).toBe(40);
  });
  it("throws NO_COST for a missing price", () => {
    expect(() => rollUp(BOMS, "table", () => null)).toThrowError(/no cost/);
  });
  it("a part with no BOM is its own cost", () => {
    expect(rollUp(BOMS, "rail", () => 300).material).toBe(300);
  });
});
