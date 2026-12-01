import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { SALES } from "../../src/demo-connectors/sales";
import { runsOf } from "../../src/demo-connectors/state";
import { TRACKER } from "../../src/demo-connectors/tracker";
import { pipelineOf } from "../../src/kernel/opp-port";

const src = buildDemoSource();
const d = src.at({});
const p = d.people.personas();
const owners = { hr: p.hrId, gm: p.gmId, manager: p.managerId };
const DAY = "2026-10-27";

const runSales = (s: DemoState, on = DAY): DemoState => reduce(s,
  { type: "dcn-run", connector: "sales", batch: SALES.fetch(on), owners,
    by: p.hrId, on });
const runTracker = (s: DemoState, on = DAY): DemoState => reduce(s,
  { type: "dcn-run", connector: "tracker", batch: TRACKER.fetch(on),
    owners, by: p.hrId, on });

/** The opportunities this connector made, from the CRM's own world. */
const ours = (s: DemoState) => Object.values(s.demoConnLinks).flatMap((id) =>
  pipelineOf(s).rows.filter((o) => o.id === id));

describe("a run of the sales connector", () => {
  it("writes opportunities through the CRM and logs the counts", () => {
    const s = runSales(INITIAL);
    expect(ours(s)).toHaveLength(5);
    const log = runsOf(s, "sales")[0];
    expect(log).toMatchObject({ created: 5, updated: 0, skipped: 0,
      failed: 1, rows: 6, connector: "sales", on: DAY });
    expect(log?.problems).toEqual([{ ext: "S-1099",
      code: "stage-unknown" }]);
    expect(ours(s).every((o) => Number.isSafeInteger(o.amountFils))).toBe(true);
    expect(ours(s).map((o) => o.owner).sort())
      .toEqual([p.gmId, p.gmId, p.hrId, p.hrId, p.managerId].sort());
  });

  it("never duplicates: a second run creates nothing", () => {
    const one = runSales(INITIAL);
    const two = runSales(one);
    expect(ours(two)).toHaveLength(5);
    expect(pipelineOf(two).rows).toHaveLength(pipelineOf(one).rows.length);
    const [latest, first] = runsOf(two, "sales");
    expect(latest).toMatchObject({ created: 0, updated: 0, skipped: 5,
      failed: 1 });
    expect(first?.created).toBe(5);
  });

  it("updates a deal that moved in the sales system", () => {
    const one = runSales(INITIAL);
    const two = runSales(one, "2026-11-30");
    expect(ours(two)).toHaveLength(5);
    const log = runsOf(two, "sales")[0];
    expect(log).toMatchObject({ created: 0, updated: 3, skipped: 2 });
    const meridian = ours(two).find((o) =>
      o.name.startsWith("Meridian"));
    expect(meridian).toMatchObject({ amountFils: 19250000,
      stage: "contacted" });
  });

  it("puts the run log in order, newest first, and only adds to it", () => {
    const three = runSales(runSales(runSales(INITIAL)));
    expect(three.demoConnRuns).toHaveLength(3);
    expect(runsOf(three, "sales").map((r) => r.seq)).toEqual([3, 2, 1]);
    expect(three.demoConnRuns.map((r) => r.seq)).toEqual([1, 2, 3]);
  });

  it("is refused for the IT seat and a read-only seat", () => {
    const it = { ...INITIAL, role: "it" as const };
    expect(runSales(it)).toBe(it);
    const ro = { ...INITIAL, readOnly: true };
    expect(runSales(ro)).toBe(ro);
  });
});

describe("a run of the tracker connector", () => {
  it("links each issue to a project task in the shared list", () => {
    const s = runTracker(INITIAL);
    expect(s.tasksMade).toHaveLength(4);
    expect(s.tasksMade.every((t) => t.linkedTo?.type === "project"))
      .toBe(true);
    expect(s.tasksMade.some((t) => t.title.startsWith("DEMO-101")))
      .toBe(true);
    // DEMO-101 is done in the tracker, so its task starts done.
    const t101 = s.tasksMade.find((t) => t.title.startsWith("DEMO-101"));
    expect(s.tasksDone).toContain(t101?.id);
    expect(runsOf(s, "tracker")[0]).toMatchObject({ created: 4,
      failed: 1 });
  });

  it("does not duplicate tasks on a second run", () => {
    const two = runTracker(runTracker(INITIAL));
    expect(two.tasksMade).toHaveLength(4);
    expect(runsOf(two, "tracker")[0]).toMatchObject({ created: 0,
      updated: 0, skipped: 4 });
  });

  it("marks the task done when the issue goes to done", () => {
    const one = runTracker(INITIAL);
    const t102 = one.tasksMade.find((t) => t.title.startsWith("DEMO-102"));
    expect(one.tasksDone).not.toContain(t102?.id);
    const two = runTracker(one, "2026-11-06");
    expect(two.tasksDone).toContain(t102?.id);
    expect(runsOf(two, "tracker")[0]?.updated).toBe(1);
  });

  it("sends the issue to done when the task is marked done", () => {
    const one = runTracker(INITIAL);
    const t104 = one.tasksMade.find((t) => t.title.startsWith("DEMO-104"));
    const id = t104?.id ?? "";
    const marked = reduce(one, { type: "task-mark-done", id, by: p.hrId,
      on: DAY } as Action);
    const two = runTracker(marked);
    expect(two.demoConnRemote["tracker|I-104"]).toBe("done");
    expect(runsOf(two, "tracker")[0]?.updated).toBe(1);
    // Next run: both sides agree, nothing more to do.
    const three = runTracker(two);
    expect(runsOf(three, "tracker")[0]).toMatchObject({ updated: 0,
      created: 0 });
  });
});

describe("the mapping and the audit trail", () => {
  const off = (s: DemoState, enabled: boolean): DemoState => reduce(s,
    { type: "dcn-map", connector: "sales", row: "value", enabled,
      by: p.hrId, on: DAY });

  it("switches a row off and on, and ignores a change of nothing", () => {
    const a = off(INITIAL, false);
    expect(a.demoConnOff).toEqual({ "sales|value": true });
    expect(off(a, false)).toBe(a);
    expect(off(a, true).demoConnOff).toEqual({});
    expect(reduce(INITIAL, { type: "dcn-map", connector: "sales",
      row: "nope", enabled: false, by: p.hrId, on: DAY })).toBe(INITIAL);
  });

  it("writes an audit line for a run and a switch, with no amount", () => {
    const run: Action = { type: "dcn-run", connector: "sales",
      batch: SALES.fetch(DAY), owners, by: p.hrId, on: DAY };
    const e = auditFor(run, INITIAL, d);
    expect(e?.summary).toContain("Sales system (Demo connector)");
    expect(e?.summary).toContain("5 created");
    expect(e?.summary).not.toMatch(/AED|\d{5,}/);
    const m = auditFor({ type: "dcn-map", connector: "tracker",
      row: "status", enabled: false, by: p.hrId, on: DAY }, INITIAL, d);
    expect(m?.summary).toContain("switched off");
    expect(m?.summary).toContain("Issue tracker (Demo connector)");
  });

  it("writes no audit line for a step the reducer ignores", () => {
    const e = auditFor({ type: "dcn-map", connector: "sales",
      row: "value", enabled: true, by: p.hrId, on: DAY }, INITIAL, d);
    expect(e).toBeNull();
  });
});
