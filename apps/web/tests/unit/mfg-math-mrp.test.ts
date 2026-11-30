import { describe, expect, it } from "vitest";
import type { BomDef } from "../../src/manufacturing/math/bom";
import { runMrp, type MrpPart }
  from "../../src/manufacturing/math/mrp";

const AS = "2026-12-01";
const P = (id: string, over: Partial<MrpPart> = {}): MrpPart => ({ id,
  kind: "buy", leadDays: 0, lotSize: 1, safety: 0, onHand: 0, reserved: 0,
  ...over });
const bom = (partId: string, lines: [string, number][]): BomDef => ({
  id: `${partId}-1`, partId, version: 1, status: "active",
  lines: lines.map(([p, q]) => ({ id: p, partId: p, qty: q, scrapBp: 0,
    altGroup: "" })) });
const run = (over: Partial<Parameters<typeof runMrp>[0]>) => runMrp({
  asOf: AS, parts: [], boms: [], demand: [], supply: [], horizonDays: 30,
  ...over });

describe("runMrp", () => {
  it("plans nothing when stock covers demand", () => {
    const r = run({ parts: [P("a", { onHand: 10 })],
      demand: [{ partId: "a", qty: 10, date: "2026-12-05" }] });
    expect(r.planned).toEqual([]);
  });
  it("plans the shortfall due on the day with lead time", () => {
    const r = run({ parts: [P("a", { onHand: 4, leadDays: 3 })],
      demand: [{ partId: "a", qty: 10, date: "2026-12-10" }] });
    expect(r.planned).toEqual([{ partId: "a", kind: "buy", qty: 6,
      dueDate: "2026-12-10", releaseDate: "2026-12-07", reason: "demand",
      late: false }]);
  });
  it("rounds up to the lot size", () => {
    const r = run({ parts: [P("a", { lotSize: 25 })],
      demand: [{ partId: "a", qty: 30, date: "2026-12-02" }] });
    expect(r.planned[0]!.qty).toBe(50);
  });
  it("counts open supply so need is not planned twice", () => {
    const r = run({ parts: [P("a")],
      demand: [{ partId: "a", qty: 10, date: "2026-12-05" }],
      supply: [{ partId: "a", qty: 10, date: "2026-12-04", ref: "PO-1" }] });
    expect(r.planned).toEqual([]);
  });
  it("plans only the part not covered by supply", () => {
    const r = run({ parts: [P("a")],
      demand: [{ partId: "a", qty: 10, date: "2026-12-05" }],
      supply: [{ partId: "a", qty: 7, date: "2026-12-04", ref: "PO-1" }] });
    expect(r.planned[0]!.qty).toBe(3);
  });
  it("needs supply that arrives after the demand day", () => {
    const r = run({ parts: [P("a")],
      demand: [{ partId: "a", qty: 5, date: "2026-12-03" }],
      supply: [{ partId: "a", qty: 5, date: "2026-12-09", ref: "PO-1" }] });
    expect(r.planned).toHaveLength(1);
    expect(r.planned[0]!.dueDate).toBe("2026-12-03");
  });
  it("keeps safety stock back", () => {
    const r = run({ parts: [P("a", { onHand: 10, safety: 4 })],
      demand: [{ partId: "a", qty: 8, date: "2026-12-05" }] });
    expect(r.planned[0]!.qty).toBe(2);
  });
  it("does not use reserved stock", () => {
    const r = run({ parts: [P("a", { onHand: 10, reserved: 6 })],
      demand: [{ partId: "a", qty: 8, date: "2026-12-05" }] });
    expect(r.planned[0]!.qty).toBe(4);
  });
  it("flags an order whose release day has passed", () => {
    const r = run({ parts: [P("a", { leadDays: 5 })],
      demand: [{ partId: "a", qty: 3, date: "2026-12-03" }] });
    expect(r.planned[0]).toMatchObject({ late: true,
      releaseDate: AS, dueDate: "2026-12-03" });
    expect(r.shortages).toEqual([{ partId: "a", date: "2026-12-03",
      short: 3 }]);
  });
  it("treats past-dated demand as today", () => {
    const r = run({ parts: [P("a")],
      demand: [{ partId: "a", qty: 2, date: "2026-11-20" }] });
    expect(r.planned[0]!.dueDate).toBe(AS);
  });
  it("ignores demand beyond the horizon", () => {
    const r = run({ parts: [P("a")], horizonDays: 5,
      demand: [{ partId: "a", qty: 2, date: "2027-02-01" }] });
    expect(r.planned).toEqual([]);
  });
  it("makes a parent and pulls its parts on the release day", () => {
    const r = run({
      parts: [P("t", { kind: "make", leadDays: 4 }),
        P("leg", { leadDays: 2 }), P("top", { onHand: 5 })],
      boms: [bom("t", [["leg", 4], ["top", 1]])],
      demand: [{ partId: "t", qty: 3, date: "2026-12-10" }] });
    const leg = r.planned.find((p) => p.partId === "leg")!;
    expect(leg).toMatchObject({ qty: 12, dueDate: "2026-12-06",
      releaseDate: "2026-12-04", reason: "parent:t" });
    expect(r.planned.find((p) => p.partId === "top")).toBeUndefined();
    expect(r.planned.find((p) => p.partId === "t")!.releaseDate)
      .toBe("2026-12-06");
  });
  it("plans a sub-assembly before its parts (multi-level)", () => {
    const r = run({
      parts: [P("t", { kind: "make", leadDays: 2 }),
        P("f", { kind: "make", leadDays: 3 }), P("rail", { leadDays: 1 })],
      boms: [bom("t", [["f", 1]]), bom("f", [["rail", 2]])],
      demand: [{ partId: "t", qty: 5, date: "2026-12-20" }] });
    expect(r.planned.map((p) => [p.partId, p.releaseDate, p.qty])).toEqual([
      ["rail", "2026-12-14", 10], ["f", "2026-12-15", 5],
      ["t", "2026-12-18", 5]]);
  });
  it("uses free sub-assembly stock before making more", () => {
    const r = run({
      parts: [P("t", { kind: "make" }), P("f", { onHand: 3 })],
      boms: [bom("t", [["f", 1]])],
      demand: [{ partId: "t", qty: 5, date: "2026-12-20" }] });
    expect(r.planned.find((p) => p.partId === "f")!.qty).toBe(2);
  });
  it("is deterministic and sorted by release date then part", () => {
    const parts = [P("b"), P("a")];
    const demand = [{ partId: "b", qty: 1, date: "2026-12-04" },
      { partId: "a", qty: 1, date: "2026-12-04" }];
    const r1 = run({ parts, demand });
    const r2 = run({ parts: [...parts].reverse(),
      demand: [...demand].reverse() });
    expect(r1).toEqual(r2);
    expect(r1.planned.map((p) => p.partId)).toEqual(["a", "b"]);
  });
  it("plans a second order when need returns later", () => {
    const r = run({ parts: [P("a", { onHand: 5 })],
      demand: [{ partId: "a", qty: 5, date: "2026-12-02" },
        { partId: "a", qty: 4, date: "2026-12-09" }] });
    expect(r.planned).toHaveLength(1);
    expect(r.planned[0]).toMatchObject({ qty: 4, dueDate: "2026-12-09" });
  });
  it("rejects fractions and a zero lot", () => {
    expect(() => run({ parts: [P("a", { onHand: 1.5 })] })).toThrow();
    expect(() => run({ parts: [P("a", { lotSize: 0 })] })).toThrow();
  });
  it("refuses a component that is not a known part", () => {
    expect(() => run({ parts: [P("t", { kind: "make" })],
      boms: [bom("t", [["ghost", 1]])],
      demand: [{ partId: "t", qty: 1, date: AS }] })).toThrow(/ghost/);
  });
});
