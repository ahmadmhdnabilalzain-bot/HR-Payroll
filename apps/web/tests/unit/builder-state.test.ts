import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import type { BuilderAction } from "../../src/reports/builder/types";

const DEF = { dataset: "x", columns: ["a"], filters: [], groupBy: null,
  aggs: {}, sort: null, totals: false } as const;
const view = { name: "V", def: DEF, by: "emp-001", role: "hr" as const,
  on: "2026-11-30", sharedWith: [] };
const token = { client: "BI", datasets: ["x"], hint: "ab12",
  digest: "0".repeat(64), by: "emp-001", on: "2026-11-30", revoked: false };
const run = (s: DemoState, ...a: BuilderAction[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);

describe("report builder reducer", () => {
  it("starts ON and empty", () => {
    expect(INITIAL.rbuilder.on).toBe(true);
    expect(INITIAL.rbuilder.log).toEqual([]);
  });

  it("makes rbv-N and rbt-N ids from next, one log line per action", () => {
    const s = run(INITIAL, { type: "rb-set", on: false },
      { type: "rb-set", on: true },
      { type: "rb-view-save", view }, { type: "rb-token-add", token },
      { type: "rb-view-share", id: "rbv-1", sharedWith: ["gm"] },
      { type: "rb-export", what: "V", format: "csv", by: "emp-001",
        role: "hr", on: "2026-11-30" },
      { type: "rb-token-revoke", id: "rbt-2" },
      { type: "rb-view-remove", id: "rbv-1" });
    const r = s.rbuilder;
    expect(r.on).toBe(true);
    expect(r.tokens[0]).toMatchObject({ id: "rbt-2", revoked: true });
    expect(r.views).toEqual([]);
    expect(r.next).toBe(3);
    expect(r.log.map((l) => l.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(r.log.some((l) => /approved/i.test(l.text))).toBe(false);
  });

  it("share keeps only the other shareable seat, never the owner", () => {
    const s = run(INITIAL, { type: "rb-view-save", view },
      { type: "rb-view-share", id: "rbv-1",
        sharedWith: ["hr", "gm", "it", "employee"] });
    expect(s.rbuilder.views[0]!.sharedWith).toEqual(["gm"]);
  });

  it("undo paths: off again, unshare, re-save after remove", () => {
    const a = run(INITIAL, { type: "rb-set", on: false },
      { type: "rb-set", on: true });
    expect(a.rbuilder.on).toBe(true);
    expect(a.rbuilder.log).toHaveLength(2);
    const b = run(INITIAL, { type: "rb-view-save", view },
      { type: "rb-view-share", id: "rbv-1", sharedWith: ["gm"] },
      { type: "rb-view-share", id: "rbv-1", sharedWith: [] });
    expect(b.rbuilder.views[0]!.sharedWith).toEqual([]);
    const c = run(INITIAL, { type: "rb-view-save", view },
      { type: "rb-view-remove", id: "rbv-1" },
      { type: "rb-view-save", view });
    expect(c.rbuilder.views.map((v) => v.id)).toEqual(["rbv-2"]);
  });

  it("an unknown id changes nothing", () => {
    expect(reduce(INITIAL, { type: "rb-view-remove", id: "nope" }))
      .toBe(INITIAL);
    expect(reduce(INITIAL, { type: "rb-token-revoke", id: "nope" }))
      .toBe(INITIAL);
  });
});

describe("report builder audit", () => {
  const d = buildDemoData();
  it("writes a line for every action type, never the word approved", () => {
    const base = run(INITIAL, { type: "rb-view-save", view },
      { type: "rb-token-add", token });
    const all: BuilderAction[] = [{ type: "rb-set", on: true },
      { type: "rb-set", on: false }, { type: "rb-view-save", view },
      { type: "rb-view-remove", id: "rbv-1" },
      { type: "rb-view-share", id: "rbv-1", sharedWith: ["gm"] },
      { type: "rb-view-share", id: "rbv-1", sharedWith: [] },
      { type: "rb-token-add", token },
      { type: "rb-token-revoke", id: "rbt-2" },
      { type: "rb-export", what: "V", format: "pdf", by: "emp-001",
        role: "hr", on: "2026-11-30" }];
    for (const a of all) {
      const e = auditFor(a, base, d);
      expect(e, a.type).not.toBeNull();
      expect(e!.action).toMatch(/^reports\.builder-/);
      expect(/approved/i.test(e!.summary)).toBe(false);
    }
  });
});
