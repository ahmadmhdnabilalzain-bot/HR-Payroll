import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { OkrDraftEvent } from "../../src/demo/okr-state";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { visibleIds } from "../../src/demo/time-off";
import { approvalItems } from "../../src/demo/approvals";
import { buildView } from "../../src/okr/model";
import { chainOf, okrView, viewerOf, visibleView } from "../../src/okr/store";

const src = buildDemoSource();
const d = src.at({});
const asOf = d.people.asOf;
const start = (role: DemoState["role"] = "hr"): DemoState =>
  ({ ...INITIAL, role });
const log = (s: DemoState, e: OkrDraftEvent): DemoState =>
  reduce(s, { type: "okr-log", event: e });
const by = "emp-017";
const view = (s: DemoState) => okrView(d, s);

describe("the seeded picture", () => {
  const v = view(start());
  it("reads linked key results exactly as the Goals page does", () => {
    const goals = d.team.goals();
    const linked = v.krs.filter((k) => k.source?.kind === "goal");
    expect(linked.length).toBeGreaterThan(20);
    for (const k of linked) {
      const g = goals.find((x) => x.id === (k.source as
        { goalId: string }).goalId)!;
      const want = g.status === "at-risk" ? "at-risk"
        : g.status === "done" ? "done" : "on-track";
      expect([k.id, k.status]).toEqual([k.id, want]);
      expect(Math.floor(k.progress * 100 + 1e-9)).toBe(g.progressPct);
    }
  });
  it("has some key results at risk and some on track", () => {
    expect(v.krs.filter((k) => k.status === "at-risk").length)
      .toBeGreaterThan(5);
    expect(v.krs.filter((k) => k.status === "on-track").length)
      .toBeGreaterThan(10);
    const stale = v.kr("kr-q4-ops-2")!;
    expect(stale.reasons).toContain("stale");
    expect(stale.daysSince).toBe(21);
  });
  it("rolls company objectives up from the objectives aligned to them", () => {
    const co = v.obj("ob-co-service")!;
    const kids = v.kids(co.id);
    expect(kids.length).toBeGreaterThan(0);
    expect(co.rolled).not.toBe(co.progress);
    expect(co.rolled).toBeGreaterThanOrEqual(0);
    expect(co.rolled).toBeLessThanOrEqual(1);
  });
  it("leaves HR's Waiting for a decision at four", () => {
    const waiting = approvalItems(d, start("hr"));
    expect(waiting.length).toBeGreaterThan(0);
    const s = log(start(), { kind: "checkin", krId: "kr-q4-017-1", by,
      on: asOf, value: 5, confidence: "on-track", comment: "x" });
    expect(approvalItems(d, s)).toEqual(waiting);
  });
});

describe("a check-in", () => {
  it("moves the value, the progress and the history", () => {
    const before = view(start()).kr("kr-q4-017-1")!;
    expect(before.current).toBe(6);
    const s = log(start(), { kind: "checkin", krId: "kr-q4-017-1", by,
      on: asOf, value: 3, confidence: "on-track", comment: "Two fixed." });
    const k = view(s).kr("kr-q4-017-1")!;
    expect(k.current).toBe(3);
    expect(k.progress).toBeGreaterThan(before.progress);
    expect(k.checkIns[0]!.comment).toBe("Two fixed.");
    expect(k.checkIns).toHaveLength(before.checkIns.length + 1);
    expect(k.daysSince).toBe(0);
    expect(k.confidence).toBe("on-track");
  });
  it("can be taken back", () => {
    let s = log(start(), { kind: "checkin", krId: "kr-q4-017-1", by,
      on: asOf, value: 3, confidence: "watch", comment: "x" });
    s = reduce(s, { type: "okr-unlog", seq: s.okrLog[0]!.seq });
    expect(view(s).kr("kr-q4-017-1")!.current).toBe(6);
    expect(reduce(s, { type: "okr-unlog", seq: 99 })).toBe(s);
  });
  it("on a stale key result clears the stale reason", () => {
    const s = log(start(), { kind: "checkin", krId: "kr-q4-ops-2", by,
      on: asOf, value: 18, confidence: "watch", comment: "Chased." });
    expect(view(s).kr("kr-q4-ops-2")!.reasons).not.toContain("stale");
  });
  it("cannot move a key result fed by live data", () => {
    const k0 = view(start()).kr("kr-co-service-1")!;
    const s = log(start(), { kind: "checkin", krId: "kr-co-service-1",
      by, on: asOf, value: 90, confidence: "watch", comment: "note" });
    const k = view(s).kr("kr-co-service-1")!;
    expect(k.current).toBe(k0.current);
    expect(k.checkIns[0]!.comment).toBe("note");
    expect(k.live).toBe(true);
  });
});

describe("the owner on leave", () => {
  it("makes an open key result at risk", () => {
    const base = okrView(d, start());
    const k = base.kr("kr-q4-016-1")!;
    expect(k.reasons).not.toContain("away");
    const v = buildView({ data: d.okr, log: [], asOf,
      away: new Set([k.ownerId]) });
    expect(v.kr("kr-q4-016-1")!.reasons).toContain("away");
    expect(v.kr("kr-q4-016-1")!.status).toBe("at-risk");
    expect(v.kr("kr-q3-ops-2")!.reasons).toEqual([]);
  });
});

describe("new objectives, alignment and weights", () => {
  const draft = { cycleId: "q4-2026", level: "personal" as const,
    title: "Learn the new tool", why: "Faster work", ownerId: by,
    departmentId: "dept-ops", parentId: null, contributors: [],
    theme: "efficiency" as const, krs: [{ title: "Lessons done",
      unit: "count" as const, direction: "up" as const, start: 0,
      target: 5, weight: 1, ownerId: by, source: null,
      basis: "Typed" }] };
  it("makes the objective and its key results from one entry", () => {
    const s = log(start(), { kind: "objective", draft, by, on: asOf,
      auto: false });
    const v = view(s);
    const o = v.obj("ob-new-1")!;
    expect(o.krs.map((k) => k.id)).toEqual(["kr-new-1-1"]);
    expect(o.parentId).toBeNull();
    expect(o.krs[0]!.lastOn).toBe(asOf);
    const s2 = log(s, { kind: "align", objectiveId: "ob-new-1",
      parentId: "ob-q4-ops", by, on: asOf });
    expect(view(s2).kids("ob-q4-ops").map((x) => x.id))
      .toContain("ob-new-1");
  });
  it("lets a weight change the objective's progress", () => {
    const before = view(start()).obj("ob-q4-ops")!.progress;
    const s = log(start(), { kind: "weight", krId: "kr-q4-ops-1",
      weight: 1000, by, on: asOf });
    const after = view(s).obj("ob-q4-ops")!;
    expect(after.progress).not.toBe(before);
    expect(after.progress).toBeCloseTo(after.krs[0]!.progress, 1);
  });
});

describe("the quarter's end", () => {
  it("carries an unfinished key result once, from where it stopped", () => {
    const e: OkrDraftEvent = { kind: "carry", krId: "kr-q3-ops-2",
      toCycleId: "q4-2026", by, on: asOf };
    const s = log(log(start(), e), e);
    const v = view(s);
    const k = v.kr("kr-q3-ops-2@q4-2026")!;
    expect(v.krs.filter((x) => x.id === k.id)).toHaveLength(1);
    expect([k.start, k.target, k.current]).toEqual([8, 12, 8]);
    expect(k.progress).toBe(0);
    expect(k.carriedFrom).toBe("kr-q3-ops-2");
    expect(v.obj("ob-q3-ops@q4-2026")!.cycleId).toBe("q4-2026");
    expect(v.krs.filter((x) => x.objectiveId === "ob-q3-ops@q4-2026"))
      .toHaveLength(1);
  });
  it("closes a cycle and freezes its key results, and can reopen", () => {
    let s = log(start(), { kind: "close", cycleId: "q4-2026", by,
      on: asOf });
    const v = view(s);
    expect(v.cycle("q4-2026")!.state).toBe("closed");
    expect(v.kr("kr-q4-ops-2")!.status).toBe("short");
    expect(v.kr("kr-q4-ops-2")!.reasons).toEqual([]);
    s = reduce(s, { type: "okr-unlog", seq: s.okrLog[0]!.seq });
    expect(view(s).cycle("q4-2026")!.state).toBe("open");
  });
  it("keeps the latest saved review over the seeded one", () => {
    const s = log(start(), { kind: "review", cycleId: "q3-2026",
      summary: "Edited", decisions: ["One"], by, on: asOf });
    const r = view(s).reviews.filter((x) => x.cycleId === "q3-2026");
    expect(r).toHaveLength(1);
    expect(r[0]!.summary).toBe("Edited");
  });
});

describe("what each role may read of the picture", () => {
  const all = view(start());
  const see = (role: DemoState["role"], readOnly = false) => {
    const s = { ...start(role), readOnly };
    return visibleView(all, viewerOf(d, s));
  };
  it("shows the IT manager company objectives and their own only", () => {
    const v = see("it");
    expect(v.objs.some((o) => o.level === "department")).toBe(false);
    const own = v.objs.filter((o) => o.level === "personal");
    expect(own.map((o) => o.ownerId)).toEqual(["emp-030"]);
    expect(v.obj("ob-q4-031")).toBeUndefined();
    expect(v.kr("kr-q4-031-1")).toBeUndefined();
  });
  it("shows the chairman no personal objective", () => {
    const v = see("gm", true);
    expect(v.objs.some((o) => o.level === "personal")).toBe(false);
    expect(v.objs.some((o) => o.level === "department")).toBe(true);
  });
  it("shows the employee their own and no colleague's", () => {
    const v = see("employee");
    const mine = v.objs.filter((o) => o.level === "personal");
    expect(mine.length).toBeGreaterThan(0);
    for (const o of mine) expect(o.ownerId).toBe("emp-017");
  });
  it("shows the line manager the team's personal objectives", () => {
    const v = see("manager");
    const owners = new Set(v.objs.filter((o) => o.level === "personal")
      .map((o) => o.ownerId));
    expect(owners.has("emp-016")).toBe(true);
    expect(owners.has("emp-017")).toBe(true);
    expect(owners.has("emp-028")).toBe(false);
  });
  it("shows HR and the GM everything", () => {
    expect(see("hr").objs).toHaveLength(all.objs.length);
    expect(see("gm").objs).toHaveLength(all.objs.length);
  });
  it("follows the line: the employee's chain starts at their manager", () => {
    expect(chainOf(d, "emp-017")).toContain("emp-016");
    expect(visibleIds(d, { role: "hr" }).length).toBeGreaterThan(20);
  });
});
