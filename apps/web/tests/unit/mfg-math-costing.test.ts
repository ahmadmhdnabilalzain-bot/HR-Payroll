import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { absorb, standardCost, unitCostOf, variance }
  from "../../src/manufacturing/math/costing";
import { oee, oeeOf } from "../../src/manufacturing/math/oee";
import { mulDiv, opMinutes, routingCost, type RoutingOp }
  from "../../src/manufacturing/math/routing";

const OP = (seq: number, wcId: string, setupMin: number,
  runMinPerUnit: number, supplier = "", feePerUnit = 0): RoutingOp =>
  ({ seq, wcId, name: `op${seq}`, setupMin, runMinPerUnit, supplier,
    feePerUnit });
const RATES = (id: string) => id === "cnc"
  ? { labourPerHour: 3000, overheadPerHour: 4500 }
  : { labourPerHour: 2000, overheadPerHour: 1000 };

describe("mulDiv", () => {
  it("rounds half up and is exact for big values", () => {
    expect(mulDiv(5, 1, 2)).toBe(3);
    expect(mulDiv(4, 1, 3)).toBe(1);
    expect(mulDiv(-5, 1, 2)).toBe(-3);
    expect(mulDiv(9_007_199_254, 1000, 1000)).toBe(9_007_199_254);
  });
  it("refuses fractions and a zero divisor", () => {
    expect(() => mulDiv(1.5, 1, 2)).toThrow();
    expect(() => mulDiv(1, 1, 0)).toThrow();
  });
});

describe("routing", () => {
  it("is setup plus run time", () => {
    expect(opMinutes(OP(10, "cnc", 30, 4), 10)).toBe(70);
  });
  it("costs labour and overhead per operation, rounded once", () => {
    const c = routingCost([OP(10, "cnc", 30, 4), OP(20, "wld", 0, 1)], 10,
      RATES);
    // cnc 70 min: labour 3500, overhead 5250; wld 10 min: 333, 167
    expect(c).toEqual({ labour: 3833, overhead: 5417, subcontract: 0,
      minutes: 80 });
  });
  it("charges a subcontract step by the unit, no work centre time", () => {
    const c = routingCost([OP(10, "cnc", 0, 2), OP(20, "", 60, 5,
      "Gulf Coaters", 800)], 10, RATES);
    expect(c.subcontract).toBe(8000);
    expect(c.minutes).toBe(20);
  });
  it("refuses a negative time", () => {
    expect(() => opMinutes(OP(1, "cnc", -1, 1), 1)).toThrow();
  });
});

describe("costing", () => {
  const std = { material: 1000, labour: 300, overhead: 450,
    subcontract: 100 };
  it("adds the four heads", () => {
    expect(standardCost(std)).toBe(1850);
  });
  it("absorbs time at a rate and divides cost per unit", () => {
    expect(absorb(90, 3000)).toBe(4500);
    expect(unitCostOf(1000, 3)).toBe(333);
    expect(unitCostOf(1001, 2)).toBe(501);
    expect(() => unitCostOf(1, 0)).toThrow();
  });
  it("is zero when actual equals standard", () => {
    const v = variance({ goodQty: 10, stdPerUnit: std, actual: {
      material: 10000, labour: 3000, overhead: 4500, subcontract: 1000 } });
    expect(v).toEqual({ materialUsage: 0, conversion: 0, subcontract: 0,
      scrapLoss: 0, total: 0 });
  });
  it("is adverse when more is spent", () => {
    const v = variance({ goodQty: 10, stdPerUnit: std, actual: {
      material: 10600, labour: 3300, overhead: 4500, subcontract: 1000 } });
    expect(v).toMatchObject({ materialUsage: 600, conversion: 300,
      total: 900 });
  });
  it("is favourable (negative) when less is spent", () => {
    const v = variance({ goodQty: 10, stdPerUnit: std, actual: {
      material: 9500, labour: 3000, overhead: 4500, subcontract: 1000 } });
    expect(v.total).toBe(-500);
  });
  it("carves scrap out of the material excess", () => {
    const v = variance({ goodQty: 8, scrapQty: 2, stdPerUnit: std, actual: {
      material: 10000, labour: 2400, overhead: 3600, subcontract: 800 } });
    expect(v.scrapLoss).toBe(2000);
    expect(v.materialUsage).toBe(0);
    expect(v.total).toBe(2000);
  });
  it("caps scrap loss at the excess and never goes negative", () => {
    const v = variance({ goodQty: 10, scrapQty: 5, stdPerUnit: std,
      actual: { material: 10000, labour: 3000, overhead: 4500,
        subcontract: 1000 } });
    expect(v.scrapLoss).toBe(0);
  });
  it("parts always sum to the total (property)", () => {
    const n = fc.integer({ min: 0, max: 1_000_000 });
    const heads = fc.record({ material: n, labour: n, overhead: n,
      subcontract: n });
    fc.assert(fc.property(fc.integer({ min: 0, max: 500 }),
      fc.integer({ min: 0, max: 50 }), heads, heads,
      (goodQty, scrapQty, stdPerUnit, actual) => {
        const v = variance({ goodQty, scrapQty, stdPerUnit, actual });
        expect(v.materialUsage + v.conversion + v.subcontract +
          v.scrapLoss).toBe(v.total);
      }));
  });
});

describe("oee", () => {
  it("works a shift through (480 planned, 60 down)", () => {
    // run 420: A 8750; 2 min x 180 = 360 -> P 8571; Q 171/180 = 9500
    const r = oee({ plannedMin: 480, downMin: 60, idealMinPerUnit: 2,
      units: 180, good: 171 });
    expect(r).toEqual({ availability: 8750, performance: 8571,
      quality: 9500, oee: 7125 });
  });
  it("is 100% when nothing is lost", () => {
    expect(oee({ plannedMin: 100, downMin: 0, idealMinPerUnit: 1,
      units: 100, good: 100 }).oee).toBe(10000);
  });
  it("caps performance at 100%", () => {
    const r = oee({ plannedMin: 100, downMin: 0, idealMinPerUnit: 2,
      units: 80, good: 80 });
    expect(r.performance).toBe(10000);
  });
  it("is zero when the line never ran", () => {
    const r = oee({ plannedMin: 100, downMin: 100, idealMinPerUnit: 1,
      units: 0, good: 0 });
    expect(r).toEqual({ availability: 0, performance: 0, quality: 0,
      oee: 0 });
  });
  it("adds up many logs, weighting ideal time by units", () => {
    const r = oeeOf([
      { plannedMin: 480, downMin: 0, idealMinPerUnit: 2, units: 200,
        good: 200 },
      { plannedMin: 480, downMin: 480, idealMinPerUnit: 5, units: 0,
        good: 0 }]);
    expect(r.availability).toBe(5000);
    expect(r.performance).toBe(8333);
  });
  it("validates its input", () => {
    const ok = { plannedMin: 10, downMin: 0, idealMinPerUnit: 1, units: 5,
      good: 5 };
    expect(() => oee({ ...ok, plannedMin: 0 })).toThrow();
    expect(() => oee({ ...ok, downMin: 11 })).toThrow();
    expect(() => oee({ ...ok, good: 6 })).toThrow();
    expect(() => oee({ ...ok, units: 1.5 })).toThrow();
  });
});
