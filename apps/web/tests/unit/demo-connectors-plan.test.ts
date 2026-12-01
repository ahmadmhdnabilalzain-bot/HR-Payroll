import { describe, expect, it } from "vitest";
import { EMPTY_PLAN, type ConnStore }
  from "../../src/demo-connectors/connector";
import { CONNECTORS, connectorOf } from "../../src/demo-connectors/registry";
import { SALES } from "../../src/demo-connectors/sales";
import { TRACKER } from "../../src/demo-connectors/tracker";

const store = (over: Partial<ConnStore> = {}): ConnStore => ({
  today: "2026-10-27", links: {}, opps: [], tasks: [], remote: {},
  stages: ["new", "contacted", "meeting", "won", "lost"], off: [],
  owners: { hr: "p-hr", gm: "p-gm", manager: "p-mgr" }, ...over });

const total = (p: typeof EMPTY_PLAN): number => p.create.length +
  p.update.length + p.skip.length + p.problems.length;

describe("the two Demo connectors", () => {
  it("carry the labels exactly, each with the words Demo connector", () => {
    expect(SALES.label).toBe("Sales system (Demo connector)");
    expect(TRACKER.label).toBe("Issue tracker (Demo connector)");
    for (const c of CONNECTORS) expect(c.label).toContain("Demo connector");
  });

  it("feed the CRM and the task list, behind one interface", () => {
    expect(SALES.target).toBe("pipe");
    expect(TRACKER.target).toBe("tasks");
    expect(connectorOf("sales")).toBe(SALES);
    expect(connectorOf("tracker")).toBe(TRACKER);
    expect(connectorOf("xero")).toBeUndefined();
    for (const c of CONNECTORS) {
      expect(typeof c.fetch).toBe("function");
      expect(typeof c.plan).toBe("function");
      expect(c.mapping.length).toBeGreaterThan(0);
      for (const m of c.mapping) expect(m.on).toBe(true);
    }
  });

  it("make fictional rows: fils are whole numbers, stages are known", () => {
    const b = SALES.fetch("2026-10-27");
    expect(b.kind).toBe("opps");
    if (b.kind !== "opps") return;
    for (const r of b.rows) {
      expect(Number.isSafeInteger(r.value)).toBe(true);
      expect(r.ext).toMatch(/^S-\d+$/);
    }
    const t = TRACKER.fetch("2026-10-27");
    expect(t.kind).toBe("issues");
    if (t.kind !== "issues") return;
    expect(t.rows.map((r) => r.key)).toContain("DEMO-101");
    for (const r of t.rows) expect(r.key).toMatch(/^DEMO-\d+$/);
  });
});

describe("the sales plan", () => {
  const batch = SALES.fetch("2026-10-27");

  it("creates every good deal on an empty CRM", () => {
    const p = SALES.plan(batch, store());
    expect(p.create).toHaveLength(5);
    expect(p.update).toHaveLength(0);
    expect(p.skip).toHaveLength(0);
  });

  it("lists a bad row as a problem and never drops it", () => {
    const p = SALES.plan(batch, store());
    expect(p.problems).toEqual([{ ext: "S-1099", code: "stage-unknown" }]);
    expect(total(p)).toBe(6);
  });

  it("is idempotent: with the links in place a second run creates nothing",
    () => {
      const first = SALES.plan(batch, store());
      const links: Record<string, string> = {};
      const opps = first.create.map((c, i) => {
        if (c.kind !== "opp-create") throw new Error("kind");
        links[c.ext] = `opp-${String(i)}`;
        return { id: `opp-${String(i)}`, name: c.row.name,
          value: c.row.value, stage: c.row.stage, closeBy: c.row.closeBy };
      });
      const again = SALES.plan(batch, store({ links, opps }));
      expect(again.create).toHaveLength(0);
      expect(again.update).toHaveLength(0);
      expect(again.skip).toHaveLength(5);
      expect(again.problems).toHaveLength(1);
    });

  it("updates only what changed when a later batch arrives", () => {
    const links: Record<string, string> = {};
    const opps = (batch.kind === "opps" ? batch.rows : []).filter((r) =>
      r.stage !== "pending-review").map((r, i) => {
      links[r.ext] = `opp-${String(i)}`;
      return { id: `opp-${String(i)}`, name: r.name, value: r.value,
        stage: r.stage, closeBy: r.closeBy };
    });
    const later = SALES.plan(SALES.fetch("2026-11-30"),
      store({ links, opps }));
    expect(later.create).toHaveLength(0);
    const hit = later.update.find((c) => c.ext === "S-1001");
    expect(hit?.kind).toBe("opp-update");
    if (hit?.kind === "opp-update") {
      expect([...hit.fields].sort()).toEqual(["stage", "value"]);
    }
    expect(later.update.map((c) => c.ext).sort())
      .toEqual(["S-1001", "S-1003", "S-1005"]);
    expect(later.skip.map((x) => x.ext).sort())
      .toEqual(["S-1002", "S-1004"]);
  });

  it("does not copy a mapping row that is switched off", () => {
    const links = { "S-1001": "opp-1" };
    const opps = [{ id: "opp-1", name: "Meridian Foods cash-management " +
      "bundle", value: 1, stage: "new", closeBy: "2027-01-31" }];
    const on = SALES.plan({ kind: "opps", rows: [
      (batch.kind === "opps" ? batch.rows : [])[0]!] },
    store({ links, opps }));
    expect(on.update).toHaveLength(1);
    const off = SALES.plan({ kind: "opps", rows: [
      (batch.kind === "opps" ? batch.rows : [])[0]!] },
    store({ links, opps, off: ["value"] }));
    expect(off.update).toHaveLength(0);
    expect(off.skip).toHaveLength(1);
  });

  it("flags a duplicate id, a missing name and a bad value", () => {
    const row = { ext: "S-1", name: "A", value: 100, stage: "new",
      closeBy: "2027-01-01", owner: "hr" };
    const p = SALES.plan({ kind: "opps", rows: [row, row,
      { ...row, ext: "S-2", name: " " },
      { ...row, ext: "S-3", value: 1.5 },
      { ...row, ext: "S-4", closeBy: "2027-02-30" },
      { ...row, ext: "S-5", owner: "nobody" }] }, store());
    expect(p.create).toHaveLength(1);
    expect(p.problems.map((x) => x.code)).toEqual(["duplicate",
      "name-missing", "value-bad", "date-bad", "owner-unknown"]);
  });
});

describe("the tracker plan", () => {
  const rows = (b: ReturnType<typeof TRACKER.fetch>) =>
    b.kind === "issues" ? b.rows : [];

  it("makes a task for each good issue and lists the one with no title",
    () => {
      const p = TRACKER.plan(TRACKER.fetch("2026-10-27"), store());
      expect(p.create).toHaveLength(4);
      expect(p.problems).toEqual([{ ext: "I-105",
        code: "title-missing" }]);
    });

  it("sends a done task back to its issue, and a done issue to its task",
    () => {
      const batch = TRACKER.fetch("2026-10-27");
      const links = { "I-102": "task-new-2", "I-101": "task-new-1" };
      const open = [{ id: "task-new-1", title: "x", done: false },
        { id: "task-new-2", title: "y", done: false }];
      // I-101 is done in the tracker, its task is open: task goes done.
      const a = TRACKER.plan(batch, store({ links, tasks: open }));
      expect(a.update).toEqual([{ kind: "task-done", ext: "I-101",
        taskId: "task-new-1" }]);
      // I-102 is in progress, its task is done: the issue goes to done.
      const done = [{ id: "task-new-1", title: "x", done: true },
        { id: "task-new-2", title: "y", done: true }];
      const b = TRACKER.plan(batch, store({ links, tasks: done }));
      expect(b.update).toEqual([{ kind: "issue-done", ext: "I-102",
        taskId: "task-new-2" }]);
      // After the write-back both sides agree and the run changes nothing.
      const c = TRACKER.plan(batch, store({ links, tasks: done,
        remote: { "I-102": "done" } }));
      expect(c.update).toHaveLength(0);
      expect(c.skip).toHaveLength(2);
    });

  it("leaves the status alone while its mapping row is off", () => {
    const batch = TRACKER.fetch("2026-10-27");
    const p = TRACKER.plan(batch, store({ links: { "I-101": "t1" },
      tasks: [{ id: "t1", title: "x", done: false }], off: ["status"] }));
    expect(p.update).toHaveLength(0);
    expect(p.skip).toEqual([{ ext: "I-101", why: "status-off" }]);
    expect(rows(batch)).toHaveLength(5);
  });

  it("reports a task that has gone", () => {
    const p = TRACKER.plan(TRACKER.fetch("2026-10-27"),
      store({ links: { "I-103": "task-gone" } }));
    expect(p.problems.map((x) => x.code)).toContain("gone");
  });
});
